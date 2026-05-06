from __future__ import annotations

import base64
import json
import time
from functools import lru_cache
from typing import Any

import httpx
from cryptography.hazmat.primitives.asymmetric import padding, rsa
from cryptography.hazmat.primitives.hashes import SHA256
from fastapi import HTTPException, Request


def _decode_segment(segment: str) -> dict[str, Any]:
    padded = segment + "=" * (-len(segment) % 4)
    return json.loads(base64.urlsafe_b64decode(padded))


def _decode_token_parts(token: str) -> tuple[dict[str, Any], dict[str, Any], bytes, bytes]:
    parts = token.split(".")
    if len(parts) != 3:
        raise HTTPException(status_code=401, detail="Invalid auth token")
    header = _decode_segment(parts[0])
    payload = _decode_segment(parts[1])
    signing_input = f"{parts[0]}.{parts[1]}".encode()
    signature = base64.urlsafe_b64decode(parts[2] + "=" * (-len(parts[2]) % 4))
    return header, payload, signing_input, signature


@lru_cache(maxsize=8)
def _jwks_for_issuer(issuer: str) -> dict[str, Any]:
    try:
        response = httpx.get(f"{issuer.rstrip('/')}/.well-known/jwks.json", timeout=5)
        response.raise_for_status()
        return response.json()
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=401, detail="Unable to verify auth token") from exc


def _public_key_from_jwk(jwk: dict[str, str]) -> rsa.RSAPublicKey:
    exponent = int.from_bytes(base64.urlsafe_b64decode(jwk["e"] + "=" * (-len(jwk["e"]) % 4)), "big")
    modulus = int.from_bytes(base64.urlsafe_b64decode(jwk["n"] + "=" * (-len(jwk["n"]) % 4)), "big")
    return rsa.RSAPublicNumbers(exponent, modulus).public_key()


def verify_clerk_token(token: str) -> str:
    header, payload, signing_input, signature = _decode_token_parts(token)
    if header.get("alg") != "RS256" or not header.get("kid"):
        raise HTTPException(status_code=401, detail="Unsupported auth token")

    issuer = payload.get("iss")
    user_id = payload.get("sub")
    if not issuer or not user_id:
        raise HTTPException(status_code=401, detail="Invalid auth token")

    now = int(time.time())
    if int(payload.get("nbf", 0)) > now or int(payload.get("exp", 0)) <= now:
        raise HTTPException(status_code=401, detail="Expired auth token")

    jwks = _jwks_for_issuer(str(issuer))
    jwk = next((key for key in jwks.get("keys", []) if key.get("kid") == header["kid"]), None)
    if not jwk:
        _jwks_for_issuer.cache_clear()
        jwks = _jwks_for_issuer(str(issuer))
        jwk = next((key for key in jwks.get("keys", []) if key.get("kid") == header["kid"]), None)
    if not jwk:
        raise HTTPException(status_code=401, detail="Unknown auth key")

    public_key = _public_key_from_jwk(jwk)
    try:
        public_key.verify(signature, signing_input, padding.PKCS1v15(), SHA256())
    except Exception as exc:
        raise HTTPException(status_code=401, detail="Invalid auth token signature") from exc
    return str(user_id)


def get_user_key(request: Request) -> str:
    auth_header = request.headers.get("authorization", "")
    if not auth_header.lower().startswith("bearer "):
        return "local"
    return verify_clerk_token(auth_header.removeprefix("Bearer ").removeprefix("bearer ").strip())

from __future__ import annotations

import hashlib
import os


def fingerprint(item: dict) -> str:
    key = f"{item.get('url', '')}:{item.get('title', '')}"
    return hashlib.sha256(key.encode()).hexdigest()[:16]


class LocalSeenStore:
    def __init__(self) -> None:
        self.seen: set[str] = set()

    def exists(self, key: str) -> bool:
        return key in self.seen

    def setex(self, key: str, _ttl: int, _value: int) -> None:
        self.seen.add(key)


def get_seen_store():
    url = os.getenv("UPSTASH_REDIS_URL") or os.getenv("UPSTASH_REDIS_REST_URL")
    token = os.getenv("UPSTASH_REDIS_TOKEN") or os.getenv("UPSTASH_REDIS_REST_TOKEN")
    if url and token:
        from upstash_redis import Redis

        return Redis(url=url, token=token)
    return LocalSeenStore()


def deduplicate(items: list[dict], redis_client=None, max_items: int | None = None) -> list[dict]:
    redis_client = redis_client or get_seen_store()
    namespace = os.getenv("DEDUP_NAMESPACE", "v2")
    unique = []
    for item in items:
        if max_items is not None and len(unique) >= max_items:
            break
        fp = fingerprint(item)
        key = f"seen:{namespace}:{fp}"
        if not redis_client.exists(key):
            redis_client.setex(key, 60 * 60 * 24 * 90, 1)
            unique.append(item)
    return unique


def dedup_node(state: dict) -> dict:
    return {"unique_items": deduplicate(state.get("raw_items", []))}

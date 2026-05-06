from __future__ import annotations

import json
import logging
import os
from datetime import datetime, timezone

from agent.prompts.distill import SYSTEM_PROMPT, build_user_prompt
from agent.state import Card

VALID_DIFFICULTY = {"beginner", "intermediate", "advanced"}
VALID_CARD_TYPES = {"tip", "pattern", "gotcha", "cli", "concept"}


def _fallback_card(item: dict) -> Card:
    body_source = item.get("body") or item.get("title") or ""
    body = " ".join(body_source.split())[:260]
    if len(body) < 80:
        body = (
            f"Track this {item.get('stack_tag', 'developer')} update because it points to "
            "a concrete implementation detail worth reviewing before it becomes production work."
        )
    return Card(
        title=(item.get("title") or "Developer insight")[:80],
        body=body,
        code_snippet=None,
        tags=[item.get("stack_tag", "developer")],
        stack_tags=[item.get("stack_tag", "developer")],
        difficulty="intermediate",
        card_type="tip",
        source_url=item.get("url", ""),
        source_name=item.get("source_name", "Unknown"),
        published_at=item.get("published_at") or datetime.now(timezone.utc).date().isoformat(),
    )


def _parse_card(payload: str, item: dict) -> Card:
    cleaned = payload.strip()
    if cleaned.startswith("```"):
        cleaned = cleaned.strip("`").removeprefix("json").strip()
    if not cleaned.startswith("{"):
        start = cleaned.find("{")
        end = cleaned.rfind("}")
        if start >= 0 and end > start:
            cleaned = cleaned[start : end + 1]

    data = json.loads(cleaned)
    data["title"] = str(data.get("title") or item.get("title") or "Developer insight")[:80]
    data["body"] = str(data.get("body") or item.get("body") or item.get("title") or "")[:280]
    if len(data["body"]) < 80:
        data["body"] = _fallback_card(item).body
    data["source_url"] = data.get("source_url") or item.get("url")
    data["source_name"] = data.get("source_name") or item.get("source_name") or "Unknown"
    data["published_at"] = data.get("published_at") or item.get("published_at")
    data["stack_tags"] = data.get("stack_tags") or [item.get("stack_tag", "developer")]
    data["tags"] = data.get("tags") or [item.get("stack_tag", "developer")]
    if not isinstance(data["tags"], list):
        data["tags"] = [str(data["tags"])]
    if not isinstance(data["stack_tags"], list):
        data["stack_tags"] = [str(data["stack_tags"])]
    if data.get("difficulty") not in VALID_DIFFICULTY:
        data["difficulty"] = "intermediate"
    if data.get("card_type") not in VALID_CARD_TYPES:
        data["card_type"] = "tip"
    if data.get("code_snippet") and len(str(data["code_snippet"]).splitlines()) > 5:
        data["code_snippet"] = None
    return Card(**data)


def distill_item(item: dict) -> Card | None:
    groq_key = os.getenv("GROQ_API_KEY")
    if groq_key:
        try:
            from groq import Groq

            client = Groq(api_key=groq_key)
            completion = client.chat.completions.create(
                model=os.getenv("GROQ_MODEL", "llama-3.1-8b-instant"),
                messages=[
                    {"role": "system", "content": SYSTEM_PROMPT},
                    {"role": "user", "content": build_user_prompt(item)},
                ],
                temperature=0.2,
                response_format={"type": "json_object"},
            )
            return _parse_card(completion.choices[0].message.content or "{}", item)
        except Exception as exc:
            logging.warning("Groq distillation failed for %s: %s", item.get("url"), exc)

    gemini_key = os.getenv("GEMINI_API_KEY")
    if gemini_key:
        try:
            from google import genai

            client = genai.Client(api_key=gemini_key)
            response = client.models.generate_content(
                model=os.getenv("GEMINI_MODEL", "gemini-2.5-flash-lite"),
                contents=f"{SYSTEM_PROMPT}\n\n{build_user_prompt(item)}",
            )
            return _parse_card(response.text or "{}", item)
        except Exception as exc:
            logging.warning("Gemini distillation failed for %s: %s", item.get("url"), exc)

    return _fallback_card(item)


def distiller_node(state: dict) -> dict:
    cards = []
    for item in state.get("unique_items", []):
        card = distill_item(item)
        if card:
            cards.append(card)
    return {"distilled_cards": cards}

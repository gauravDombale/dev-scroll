from __future__ import annotations

from datetime import datetime, timezone
from html import unescape
import re


TAG_RE = re.compile(r"<[^>]+>")


def clean_text(value: str | None, fallback: str = "") -> str:
    if not value:
        return fallback
    text = TAG_RE.sub(" ", value)
    return " ".join(unescape(text).split())


def today_iso() -> str:
    return datetime.now(timezone.utc).date().isoformat()


def normalize_item(
    *,
    title: str,
    url: str,
    body: str | None,
    published_at: str | None,
    stack_tag: str,
    source_name: str,
) -> dict:
    return {
        "title": clean_text(title, "Untitled"),
        "url": url,
        "body": clean_text(body, title),
        "published_at": published_at or today_iso(),
        "stack_tag": stack_tag,
        "source_name": source_name,
    }


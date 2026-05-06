from __future__ import annotations

import feedparser

from agent.sources.common import normalize_item


def fetch_rss(source: dict, stack_tag: str, limit: int = 8) -> list[dict]:
    feed = feedparser.parse(source["url"])
    items = []
    for entry in feed.entries[:limit]:
        items.append(
            normalize_item(
                title=entry.get("title", ""),
                url=entry.get("link", source["url"]),
                body=entry.get("summary") or entry.get("description") or "",
                published_at=entry.get("published") or entry.get("updated"),
                stack_tag=stack_tag,
                source_name=source.get("name", "RSS"),
            )
        )
    return items


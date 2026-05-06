from __future__ import annotations

import httpx

from agent.sources.common import normalize_item


def fetch_hn(source: dict, stack_tag: str, limit: int = 8) -> list[dict]:
    response = httpx.get(
        "https://hn.algolia.com/api/v1/search",
        params={"query": source["tag"], "tags": "story", "hitsPerPage": limit},
        timeout=10,
    )
    response.raise_for_status()
    return [
        normalize_item(
            title=item.get("title") or item.get("story_title") or "",
            url=item.get("url") or f"https://news.ycombinator.com/item?id={item.get('objectID')}",
            body=item.get("title") or "",
            published_at=item.get("created_at"),
            stack_tag=stack_tag,
            source_name=source.get("name", "Hacker News"),
        )
        for item in response.json().get("hits", [])
    ]


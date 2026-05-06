from __future__ import annotations

import httpx

from agent.sources.common import normalize_item


def fetch_devto(source: dict, stack_tag: str, limit: int = 8) -> list[dict]:
    response = httpx.get(
        "https://dev.to/api/articles",
        params={"tag": source["tag"], "per_page": limit, "top": 7},
        timeout=10,
    )
    response.raise_for_status()
    return [
        normalize_item(
            title=item.get("title", ""),
            url=item.get("url", ""),
            body=item.get("description") or item.get("title", ""),
            published_at=item.get("published_at"),
            stack_tag=stack_tag,
            source_name=source.get("name", "DEV.to"),
        )
        for item in response.json()
        if item.get("url")
    ]


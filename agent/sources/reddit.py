from __future__ import annotations

import httpx

from agent.sources.common import normalize_item


def fetch_reddit(source: dict, stack_tag: str, limit: int = 8) -> list[dict]:
    subreddit = source["subreddit"]
    response = httpx.get(
        f"https://www.reddit.com/r/{subreddit}/hot.json",
        params={"limit": limit},
        headers={"User-Agent": "DevScroll/0.1 public-feed-reader"},
        timeout=10,
    )
    response.raise_for_status()
    children = response.json().get("data", {}).get("children", [])
    items = []
    for child in children:
        data = child.get("data", {})
        permalink = data.get("permalink", "")
        items.append(
            normalize_item(
                title=data.get("title", ""),
                url=data.get("url") or f"https://www.reddit.com{permalink}",
                body=data.get("selftext") or data.get("title", ""),
                published_at=None,
                stack_tag=stack_tag,
                source_name=source.get("name", f"r/{subreddit}"),
            )
        )
    return items


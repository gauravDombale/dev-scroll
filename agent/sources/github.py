from __future__ import annotations

import os

import httpx

from agent.sources.common import normalize_item


def fetch_github_releases(source: dict, stack_tag: str, limit: int = 8) -> list[dict]:
    headers = {"Accept": "application/vnd.github+json"}
    token = os.getenv("GH_PAT") or os.getenv("GITHUB_TOKEN")
    if token:
        headers["Authorization"] = f"Bearer {token}"
    response = httpx.get(
        f"https://api.github.com/repos/{source['repo']}/releases",
        params={"per_page": limit},
        headers=headers,
        timeout=10,
        follow_redirects=True,
    )
    response.raise_for_status()
    return [
        normalize_item(
            title=item.get("name") or item.get("tag_name") or "",
            url=item.get("html_url", ""),
            body=item.get("body") or item.get("name") or "",
            published_at=item.get("published_at"),
            stack_tag=stack_tag,
            source_name=source.get("name", "GitHub releases"),
        )
        for item in response.json()
        if item.get("html_url")
    ]

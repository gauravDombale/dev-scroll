from __future__ import annotations

import logging

from agent.sources.devto import fetch_devto
from agent.sources.github import fetch_github_releases
from agent.sources.hn import fetch_hn
from agent.sources.reddit import fetch_reddit
from agent.sources.rss import fetch_rss


FETCHERS = {
    "rss": fetch_rss,
    "devto": fetch_devto,
    "reddit": fetch_reddit,
    "hn_algolia": fetch_hn,
    "github_releases": fetch_github_releases,
}


def scrape_stack(stack: dict) -> list[dict]:
    items: list[dict] = []
    for source in stack.get("sources", []):
        fetcher = FETCHERS.get(source.get("type"))
        if not fetcher:
            logging.warning("Unsupported source type %s", source.get("type"))
            continue
        try:
            items.extend(fetcher(source, stack["name"]))
        except Exception as exc:
            logging.warning("Source failed: %s (%s)", source.get("name"), exc)
    return items


def scraper_node(state: dict) -> dict:
    return {"raw_items": scrape_stack(state["stack"])}


from __future__ import annotations

import json
import logging
import os
from datetime import datetime, timedelta, timezone
from pathlib import Path

from agent.nodes.dedup import fingerprint
from agent.state import Card


LOCAL_DATA = Path(os.getenv("DEVSCROLL_LOCAL_DATA", "data/cards.json"))


def _prepare(card: Card, *, json_safe: bool = True) -> dict:
    now = datetime.now(timezone.utc)
    data = card.model_dump(mode="json" if json_safe else "python", by_alias=True)
    data["_id"] = data.get("_id") or fingerprint({"url": data["source_url"], "title": data["title"]})
    data["created_at"] = data.get("created_at") or (now.isoformat() if json_safe else now)
    data["expires_at"] = data.get("expires_at") or (
        (now + timedelta(days=90)).isoformat() if json_safe else now + timedelta(days=90)
    )
    return data


def _write_local(cards: list[Card]) -> dict:
    LOCAL_DATA.parent.mkdir(parents=True, exist_ok=True)
    existing = []
    if LOCAL_DATA.exists():
        existing = json.loads(LOCAL_DATA.read_text())
    by_url = {card["source_url"]: card for card in existing}
    for card in cards:
        doc = _prepare(card)
        by_url[doc["source_url"]] = doc
    LOCAL_DATA.write_text(json.dumps(list(by_url.values()), indent=2))
    return {"target": "local-json", "count": len(cards), "path": str(LOCAL_DATA)}


def _write_mongo(cards: list[Card]) -> dict:
    from pymongo import ASCENDING, DESCENDING, MongoClient, UpdateOne

    client = MongoClient(os.environ["MONGODB_URI"])
    collection = client[os.getenv("MONGODB_DB", "devscroll")]["cards"]
    collection.create_index([("source_url", ASCENDING)], unique=True)
    collection.create_index([("stack_tags", ASCENDING)])
    collection.create_index([("published_at", DESCENDING)])
    collection.create_index([("expires_at", ASCENDING)], expireAfterSeconds=0)
    collection.create_index([("tags", ASCENDING)])
    for index in collection.list_indexes():
        if index.get("key") == {"tags": 1, "stack_tags": 1}:
            collection.drop_index(index["name"])
    ops = [
        UpdateOne({"source_url": doc["source_url"]}, {"$setOnInsert": doc}, upsert=True)
        for doc in (_prepare(card, json_safe=False) for card in cards)
    ]
    if not ops:
        return {"target": "mongodb", "count": 0}
    result = collection.bulk_write(ops, ordered=False)
    return {"target": "mongodb", "count": result.upserted_count}


def write_cards(cards: list[Card]) -> dict:
    if os.getenv("MONGODB_URI"):
        try:
            return _write_mongo(cards)
        except Exception as exc:
            logging.warning("MongoDB write failed; buffering to local JSON: %s", exc)
            return _write_local(cards)
    return _write_local(cards)


def writer_node(state: dict) -> dict:
    summary = write_cards(state.get("approved_cards", []))
    return {"run_summary": summary}

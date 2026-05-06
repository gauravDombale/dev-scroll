from __future__ import annotations

import json
import os
from pathlib import Path
from typing import Any


LOCAL_DATA = Path(os.getenv("DEVSCROLL_LOCAL_DATA", "data/cards.json"))


def get_cards_collection():
    return get_collection("cards")


def get_collection(name: str):
    uri = os.getenv("MONGODB_URI")
    if not uri:
        return None
    from pymongo import MongoClient

    client = MongoClient(uri)
    return client[os.getenv("MONGODB_DB", "devscroll")][name]


def read_local_cards() -> list[dict[str, Any]]:
    if not LOCAL_DATA.exists():
        return []
    return json.loads(LOCAL_DATA.read_text())


def write_local_cards(cards: list[dict[str, Any]]) -> None:
    LOCAL_DATA.parent.mkdir(parents=True, exist_ok=True)
    LOCAL_DATA.write_text(json.dumps(cards, indent=2))

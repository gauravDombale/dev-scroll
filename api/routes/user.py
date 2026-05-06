from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from fastapi import APIRouter, Request
from pydantic import BaseModel, ConfigDict, Field

from api.auth import get_user_key
from api.db import get_collection


router = APIRouter(prefix="/user", tags=["user"])
PREFS_PATH = Path("data/preferences.json")
BOOKMARKS_PATH = Path("data/bookmarks.json")
DEFAULT_STACKS = ["python", "react-nextjs", "typescript"]


class Preferences(BaseModel):
    stacks: list[str]


class CardStats(BaseModel):
    saves: int = 0
    useful_votes: int = 0
    skips: int = 0


class BookmarkCard(BaseModel):
    model_config = ConfigDict(populate_by_name=True, serialize_by_alias=True)

    card_id: str = Field(alias="_id")
    title: str
    body: str
    code_snippet: str | None = None
    tags: list[str]
    stack_tags: list[str]
    difficulty: str
    card_type: str
    source_url: str
    source_name: str
    published_at: str
    stats: CardStats


class BookmarkList(BaseModel):
    cards: list[BookmarkCard]


def _read_json(path: Path, fallback: Any) -> Any:
    if not path.exists():
        return fallback
    return json.loads(path.read_text())


def _write_json(path: Path, data: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=2))


def _local_user_key(user_key: str) -> str:
    return user_key if user_key != "local" else "local"


@router.get("/preferences")
def get_preferences(request: Request) -> Preferences:
    user_key = get_user_key(request)
    collection = get_collection("user_preferences")
    if collection is not None:
        record = collection.find_one({"user_id": user_key}, {"_id": 0, "stacks": 1})
        return Preferences(stacks=record["stacks"] if record else DEFAULT_STACKS)

    data = _read_json(PREFS_PATH, {})
    if isinstance(data, dict) and "stacks" in data:
        return Preferences(stacks=data["stacks"])
    return Preferences(stacks=data.get(_local_user_key(user_key), DEFAULT_STACKS))


@router.put("/preferences")
def update_preferences(preferences: Preferences, request: Request) -> Preferences:
    user_key = get_user_key(request)
    collection = get_collection("user_preferences")
    if collection is not None:
        collection.update_one(
            {"user_id": user_key},
            {"$set": {"user_id": user_key, "stacks": preferences.stacks}},
            upsert=True,
        )
        return preferences

    data = _read_json(PREFS_PATH, {})
    if isinstance(data, dict) and "stacks" in data:
        data = {"local": data["stacks"]}
    data[_local_user_key(user_key)] = preferences.stacks
    _write_json(PREFS_PATH, data)
    return preferences


@router.get("/bookmarks")
def get_bookmarks(request: Request) -> BookmarkList:
    user_key = get_user_key(request)
    collection = get_collection("user_bookmarks")
    if collection is not None:
        cursor = collection.find({"user_id": user_key}, {"_id": 0, "card": 1, "saved_at": 1}).sort("saved_at", -1)
        return BookmarkList(cards=[BookmarkCard(**record["card"]) for record in cursor])

    data = _read_json(BOOKMARKS_PATH, {})
    return BookmarkList(cards=[BookmarkCard(**card) for card in data.get(_local_user_key(user_key), [])])


@router.put("/bookmarks/{card_id}")
def save_bookmark(card_id: str, card: BookmarkCard, request: Request) -> BookmarkCard:
    user_key = get_user_key(request)
    collection = get_collection("user_bookmarks")
    card_data = card.model_dump(by_alias=True)
    card_data["_id"] = card_id
    if collection is not None:
        collection.update_one(
            {"user_id": user_key, "card_id": card_id},
            {"$set": {"user_id": user_key, "card_id": card_id, "card": card_data}, "$currentDate": {"saved_at": True}},
            upsert=True,
        )
        return BookmarkCard(**card_data)

    data = _read_json(BOOKMARKS_PATH, {})
    key = _local_user_key(user_key)
    cards = [item for item in data.get(key, []) if item.get("_id") != card_id]
    data[key] = [card_data, *cards]
    _write_json(BOOKMARKS_PATH, data)
    return BookmarkCard(**card_data)


@router.delete("/bookmarks/{card_id}")
def delete_bookmark(card_id: str, request: Request) -> dict[str, bool]:
    user_key = get_user_key(request)
    collection = get_collection("user_bookmarks")
    if collection is not None:
        collection.delete_one({"user_id": user_key, "card_id": card_id})
        return {"ok": True}

    data = _read_json(BOOKMARKS_PATH, {})
    key = _local_user_key(user_key)
    data[key] = [item for item in data.get(key, []) if item.get("_id") != card_id]
    _write_json(BOOKMARKS_PATH, data)
    return {"ok": True}

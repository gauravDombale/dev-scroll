from __future__ import annotations

from fastapi import APIRouter, Query

from api.db import get_cards_collection, read_local_cards


router = APIRouter(prefix="/feed", tags=["feed"])


@router.get("")
def get_feed(
    stacks: str | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=24, ge=1, le=100),
) -> dict:
    stack_filters = [stack for stack in (stacks or "").split(",") if stack]
    skip = (page - 1) * page_size
    collection = get_cards_collection()
    if collection is not None:
        query = {"stack_tags": {"$in": stack_filters}} if stack_filters else {}
        total = collection.count_documents(query)
        cards = list(
            collection.find(query)
            .sort("published_at", -1)
            .skip(skip)
            .limit(page_size)
        )
        for card in cards:
            card["_id"] = str(card["_id"])
        return {"cards": cards, "page": page, "page_size": page_size, "total": total}

    cards = read_local_cards()
    if stack_filters:
        cards = [card for card in cards if set(card.get("stack_tags", [])) & set(stack_filters)]
    cards = sorted(cards, key=lambda card: card.get("published_at", ""), reverse=True)
    return {
        "cards": cards[skip : skip + page_size],
        "page": page,
        "page_size": page_size,
        "total": len(cards),
    }

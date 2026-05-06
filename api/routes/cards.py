from __future__ import annotations

from fastapi import APIRouter, HTTPException

from api.db import get_cards_collection, read_local_cards, write_local_cards


router = APIRouter(prefix="/cards", tags=["cards"])
VALID_ACTIONS = {
    "save": ("saves", 1),
    "unsave": ("saves", -1),
    "useful": ("useful_votes", 1),
    "unuseful": ("useful_votes", -1),
    "skip": ("skips", 1),
}


@router.post("/{card_id}/{action}")
def update_card_stat(card_id: str, action: str) -> dict:
    action_config = VALID_ACTIONS.get(action)
    if not action_config:
        raise HTTPException(status_code=404, detail="Unknown action")
    stat, delta = action_config

    collection = get_cards_collection()
    if collection is not None:
        query_ids: list[dict] = [{"_id": card_id}]
        try:
            from bson import ObjectId

            if ObjectId.is_valid(card_id):
                query_ids.append({"_id": ObjectId(card_id)})
        except Exception:
            pass

        result = collection.update_one({"$or": query_ids}, {"$inc": {f"stats.{stat}": delta}})
        if result.matched_count == 0:
            result = collection.update_one({"source_url": card_id}, {"$inc": {f"stats.{stat}": delta}})
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Card not found")
        collection.update_one({"$or": query_ids + [{"source_url": card_id}]}, {"$max": {f"stats.{stat}": 0}})
        return {"ok": True, "card_id": card_id, "stat": stat}

    cards = read_local_cards()
    for card in cards:
        if str(card.get("_id")) == card_id:
            stats = card.setdefault("stats", {"saves": 0, "useful_votes": 0, "skips": 0})
            stats[stat] = max(0, stats.get(stat, 0) + delta)
            write_local_cards(cards)
            return {"ok": True, "card_id": card_id, "stat": stat}
    raise HTTPException(status_code=404, detail="Card not found")

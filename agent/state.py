from __future__ import annotations

from datetime import datetime
from typing import Literal, TypedDict

from pydantic import BaseModel, Field, HttpUrl


Difficulty = Literal["beginner", "intermediate", "advanced"]
CardType = Literal["tip", "pattern", "gotcha", "cli", "concept"]


class RawItem(BaseModel):
    title: str
    url: str
    body: str = ""
    published_at: str | None = None
    stack_tag: str
    source_name: str


class Card(BaseModel):
    id: str | None = Field(default=None, alias="_id")
    title: str = Field(max_length=80)
    body: str = Field(max_length=280)
    code_snippet: str | None = None
    tags: list[str]
    stack_tags: list[str]
    difficulty: Difficulty
    card_type: CardType
    source_url: HttpUrl | str
    source_name: str
    published_at: str
    created_at: datetime | None = None
    expires_at: datetime | None = None
    stats: dict[str, int] = Field(
        default_factory=lambda: {"saves": 0, "useful_votes": 0, "skips": 0}
    )

    model_config = {"populate_by_name": True}


class PipelineState(TypedDict, total=False):
    stacks: list[dict]
    selected_stack: str | None
    raw_items: list[dict]
    unique_items: list[dict]
    distilled_cards: list[Card]
    approved_cards: list[Card]
    run_summary: dict


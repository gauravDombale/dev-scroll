from __future__ import annotations

from agent.state import Card


CLICKBAIT = ["you won't believe", "shocking", "amazing"]


def quality_check(card: Card) -> bool:
    checks = [
        len(card.title) >= 20,
        len(card.body) >= 80,
        len(card.stack_tags) >= 1,
        not any(word in card.title.lower() for word in CLICKBAIT),
        card.published_at is not None,
    ]
    if card.code_snippet:
        checks.append(len(card.code_snippet.splitlines()) <= 5)
    return all(checks)


def quality_gate_node(state: dict) -> dict:
    return {"approved_cards": [card for card in state.get("distilled_cards", []) if quality_check(card)]}


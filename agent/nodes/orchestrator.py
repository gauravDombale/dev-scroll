from __future__ import annotations

import json
from pathlib import Path

from agent.state import PipelineState


CONFIG_PATH = Path("config/stack_config.json")


def load_stacks(selected_stack: str | None = None) -> list[dict]:
    stacks = json.loads(CONFIG_PATH.read_text())
    if selected_stack:
        stacks = [stack for stack in stacks if stack["name"] == selected_stack]
    return stacks


def orchestrator_node(state: PipelineState) -> PipelineState:
    return {
        **state,
        "stacks": load_stacks(state.get("selected_stack")),
        "raw_items": [],
        "unique_items": [],
        "distilled_cards": [],
        "approved_cards": [],
    }


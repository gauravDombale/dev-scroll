from __future__ import annotations

import argparse
import asyncio
import logging
from datetime import datetime, timezone

from dotenv import load_dotenv
from langgraph.graph import END, StateGraph

from agent.nodes.dedup import deduplicate
from agent.nodes.distiller import distill_item
from agent.nodes.orchestrator import orchestrator_node
from agent.nodes.quality_gate import quality_check
from agent.nodes.scraper import scrape_stack
from agent.nodes.writer import write_cards
from agent.state import PipelineState


logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")


def interleave_batches(batches: list[list[dict]]) -> list[dict]:
    interleaved: list[dict] = []
    max_len = max((len(batch) for batch in batches), default=0)
    for index in range(max_len):
        for batch in batches:
            if index < len(batch):
                interleaved.append(batch[index])
    return interleaved


async def run_pipeline(selected_stack: str | None = None, max_items: int | None = None) -> dict:
    state = orchestrator_node({"selected_stack": selected_stack})
    raw_batches = await asyncio.gather(*(asyncio.to_thread(scrape_stack, stack) for stack in state["stacks"]))
    raw_items = interleave_batches(raw_batches)
    unique_items = deduplicate(raw_items, max_items=max_items)

    distilled = []
    for item in unique_items:
        card = await asyncio.to_thread(distill_item, item)
        if card:
            distilled.append(card)
        await asyncio.sleep(0.5)

    approved = [card for card in distilled if quality_check(card)]
    summary = write_cards(approved)
    summary.update(
        {
            "run_date": datetime.now(timezone.utc).isoformat(),
            "stacks": len(state["stacks"]),
            "raw_items": len(raw_items),
            "unique_items": len(unique_items),
            "distilled_cards": len(distilled),
            "approved_cards": len(approved),
        }
    )
    logging.info("Pipeline summary: %s", summary)
    return summary


def build_graph():
    graph = StateGraph(PipelineState)
    graph.add_node("orchestrator", orchestrator_node)
    graph.set_entry_point("orchestrator")
    graph.add_edge("orchestrator", END)
    return graph.compile()


def main() -> None:
    load_dotenv()
    parser = argparse.ArgumentParser(description="Run the DevScroll content pipeline.")
    parser.add_argument("--stack", help="Run only one stack by config name.")
    parser.add_argument("--max-items", type=int, help="Limit distillation items for smoke tests.")
    args = parser.parse_args()
    asyncio.run(run_pipeline(args.stack, args.max_items))


if __name__ == "__main__":
    main()

"use client";

import { SlidersHorizontal } from "lucide-react";
import type { StackConfig } from "@/types/card";

type Props = {
  stacks: StackConfig[];
  selected: string[];
  onToggle: (stack: string) => void;
  onClear: () => void;
};

export default function StackPicker({ stacks, selected, onToggle, onClear }: Props) {
  return (
    <section className="stack-picker" aria-label="Stack filters">
      <div className="section-label">
        <SlidersHorizontal aria-hidden="true" size={16} />
        <span>Stack mix</span>
      </div>
      <div className="stack-scroll">
        <button className="stack-chip" data-active={selected.length === 0} onClick={onClear} type="button">
          <span>All stacks</span>
        </button>
        {stacks.map((stack) => {
          const active = selected.includes(stack.name);
          return (
            <button
              className="stack-chip"
              data-active={active}
              key={stack.name}
              onClick={() => onToggle(stack.name)}
              type="button"
            >
              <span>{stack.display}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

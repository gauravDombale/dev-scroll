"use client";

import { ArrowUpRight, BookOpen, CalendarDays } from "lucide-react";
import type { DevCard } from "@/types/card";

type Props = {
  cards: DevCard[];
};

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value.slice(0, 12);
  }
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(date);
}

function sourceKind(sourceName: string) {
  const name = sourceName.toLowerCase();
  if (name.includes("release")) {
    return "Release";
  }
  if (name.includes("reddit")) {
    return "Discussion";
  }
  if (name.includes("hn")) {
    return "HN";
  }
  if (name.includes("dev.to")) {
    return "Article";
  }
  return "Blog";
}

export default function BlogCatalogue({ cards }: Props) {
  const entries = cards
    .filter((card, index, all) => all.findIndex((item) => item.source_url === card.source_url) === index)
    .slice(0, 18);

  return (
    <section className="catalogue-panel" aria-labelledby="catalogue-title">
      <div className="section-heading">
        <div>
          <span className="eyebrow dark">Original sources</span>
          <h2 id="catalogue-title">Blog and release catalogue</h2>
        </div>
        <BookOpen aria-hidden="true" size={20} />
      </div>

      <div className="catalogue-list">
        {entries.map((card) => (
          <article className="catalogue-item" key={card._id}>
            <div className="catalogue-meta">
              <span>{sourceKind(card.source_name)}</span>
              <span>{card.stack_tags.join(" / ")}</span>
            </div>
            <h3>{card.title}</h3>
            <p>{card.body}</p>
            <footer>
              <span>
                <CalendarDays aria-hidden="true" size={14} />
                {formatDate(card.published_at)}
              </span>
              <a href={card.source_url} rel="noreferrer" target="_blank">
                <span>{card.source_name}</span>
                <ArrowUpRight aria-hidden="true" size={15} />
              </a>
            </footer>
          </article>
        ))}
      </div>
    </section>
  );
}


"use client";

import { Bookmark, ExternalLink, RotateCcw, ThumbsUp } from "lucide-react";
import type { DevCard } from "@/types/card";

type Props = {
  card: DevCard;
  isSaved: boolean;
  isUseful: boolean;
  onAction: (action: "save" | "useful" | "skip") => void;
};

export default function Card({ card, isSaved, isUseful, onAction }: Props) {
  return (
    <article className="feed-card">
      <header className="card-meta">
        <div>
          <span className="card-type">{card.card_type}</span>
          <span>{card.difficulty}</span>
        </div>
        <a href={card.source_url} rel="noreferrer" target="_blank" title={`Open ${card.source_name}`}>
          <ExternalLink aria-hidden="true" size={16} />
        </a>
      </header>

      <div className="card-content">
        <h2>{card.title}</h2>
        <p>{card.body}</p>
        {card.code_snippet ? <pre>{card.code_snippet}</pre> : null}
      </div>

      <div className="tag-row">
        {card.stack_tags.map((tag) => (
          <span key={tag}>{tag}</span>
        ))}
      </div>

      <footer className="card-footer">
        <span className="source-name">{card.source_name}</span>
        <div className="actions">
          <button
            aria-label={isSaved ? "Remove bookmark" : "Bookmark card"}
            data-active={isSaved}
            onClick={() => onAction("save")}
            title={isSaved ? "Bookmarked" : "Bookmark"}
            type="button"
          >
            <Bookmark aria-hidden="true" size={18} />
            <span>{card.stats.saves}</span>
          </button>
          <button
            aria-label={isUseful ? "Remove useful mark" : "Mark useful"}
            data-active={isUseful}
            onClick={() => onAction("useful")}
            title={isUseful ? "Marked useful" : "Useful"}
            type="button"
          >
            <ThumbsUp aria-hidden="true" size={18} />
            <span>{card.stats.useful_votes}</span>
          </button>
          <button aria-label="Show another card" onClick={() => onAction("skip")} title="Show another" type="button">
            <RotateCcw aria-hidden="true" size={18} />
          </button>
        </div>
      </footer>
    </article>
  );
}

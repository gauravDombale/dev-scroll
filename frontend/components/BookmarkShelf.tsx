"use client";

import { BookmarkX, ExternalLink } from "lucide-react";
import type { DevCard } from "@/types/card";

type Props = {
  cards: DevCard[];
  onRemove: (card: DevCard) => void;
};

export default function BookmarkShelf({ cards, onRemove }: Props) {
  return (
    <section className="bookmark-panel" aria-label="Bookmarked cards">
      <div className="section-heading bookmark-heading">
        <div>
          <span className="eyebrow dark">Read later</span>
          <h2>Bookmarks</h2>
        </div>
        <span className="bookmark-count">{cards.length}</span>
      </div>

      {cards.length ? (
        <div className="bookmark-list">
          {cards.map((card) => (
            <article className="bookmark-item" key={card._id}>
              <div className="catalogue-meta">
                <span>{card.card_type}</span>
                <span>{card.stack_tags[0] ?? "general"}</span>
              </div>
              <h3>{card.title}</h3>
              <p>{card.body}</p>
              <footer className="bookmark-actions">
                <a href={card.source_url} rel="noreferrer" target="_blank">
                  <ExternalLink aria-hidden="true" size={14} />
                  <span>{card.source_name}</span>
                </a>
                <button aria-label="Remove bookmark" onClick={() => onRemove(card)} title="Remove bookmark" type="button">
                  <BookmarkX aria-hidden="true" size={16} />
                </button>
              </footer>
            </article>
          ))}
        </div>
      ) : (
        <div className="bookmark-empty">
          <p>Bookmark cards to keep them here for later reading.</p>
        </div>
      )}
    </section>
  );
}

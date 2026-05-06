"use client";

import { Check, X } from "lucide-react";

type Props = {
  topic: string;
  open: boolean;
  onClose: () => void;
};

export default function ChallengeModal({ topic, open, onClose }: Props) {
  if (!open) {
    return null;
  }

  return (
    <div className="modal-backdrop" role="presentation">
      <section aria-labelledby="challenge-title" aria-modal="true" className="challenge-modal" role="dialog">
        <button aria-label="Close challenge" className="modal-close" onClick={onClose} type="button">
          <X aria-hidden="true" size={18} />
        </button>
        <span className="eyebrow dark">Challenge mode</span>
        <h2 id="challenge-title">Explain one {topic} idea from memory.</h2>
        <p>
          You saved five cards in this topic. Write the rule, one tradeoff, and one situation where you
          would use it before saving more.
        </p>
        <textarea
          aria-label="Challenge answer"
          placeholder="What would you tell another engineer?"
          rows={5}
        />
        <button className="complete-button" onClick={onClose} type="button">
          <Check aria-hidden="true" size={18} />
          <span>Complete</span>
        </button>
      </section>
    </div>
  );
}

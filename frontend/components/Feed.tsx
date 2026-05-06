"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useAuth } from "@clerk/nextjs";
import { Code2, Flame, Lightbulb, Search } from "lucide-react";
import AuthControls from "@/components/AuthControls";
import BlogCatalogue from "@/components/BlogCatalogue";
import BookmarkShelf from "@/components/BookmarkShelf";
import Card from "@/components/Card";
import ChallengeModal from "@/components/ChallengeModal";
import StackPicker from "@/components/StackPicker";
import {
  getBookmarks,
  getFeed,
  getPreferences,
  recordAction,
  removeBookmark,
  saveBookmark,
  savePreferences
} from "@/lib/api";
import type { DevCard, StackConfig } from "@/types/card";

type Props = {
  initialCards: DevCard[];
  stacks: StackConfig[];
  defaultStacks: string[];
};

type AuthState = {
  isLoaded: boolean;
  isSignedIn: boolean;
  getToken: () => Promise<string | null>;
};

const clerkEnabled = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);

function interleaveByStack(cards: DevCard[]) {
  const buckets = new Map<string, DevCard[]>();
  for (const card of cards) {
    const stack = card.stack_tags[0] ?? "other";
    buckets.set(stack, [...(buckets.get(stack) ?? []), card]);
  }
  const mixed: DevCard[] = [];
  const maxLength = Math.max(...Array.from(buckets.values(), (bucket) => bucket.length), 0);
  for (let index = 0; index < maxLength; index += 1) {
    for (const bucket of buckets.values()) {
      if (bucket[index]) {
        mixed.push(bucket[index]);
      }
    }
  }
  return mixed;
}

export default function Feed({ initialCards, stacks, defaultStacks }: Props) {
  if (clerkEnabled) {
    return <ClerkFeed initialCards={initialCards} stacks={stacks} defaultStacks={defaultStacks} />;
  }

  return (
    <FeedContent
      auth={{ isLoaded: true, isSignedIn: false, getToken: async () => null }}
      defaultStacks={defaultStacks}
      initialCards={initialCards}
      stacks={stacks}
    />
  );
}

function ClerkFeed(props: Props) {
  const { getToken, isLoaded, isSignedIn } = useAuth();
  return <FeedContent {...props} auth={{ getToken, isLoaded, isSignedIn: Boolean(isSignedIn) }} />;
}

function FeedContent({ initialCards, stacks, defaultStacks, auth }: Props & { auth: AuthState }) {
  const [selected, setSelected] = useState(defaultStacks);
  const [query, setQuery] = useState("");
  const [cards, setCards] = useState(initialCards);
  const [isLoading, setIsLoading] = useState(false);
  const [viewedToday, setViewedToday] = useState(0);
  const [streak, setStreak] = useState(1);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [savedCardMap, setSavedCardMap] = useState<Record<string, DevCard>>({});
  const [usefulIds, setUsefulIds] = useState<Set<string>>(new Set());
  const [challengeTopic, setChallengeTopic] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const today = new Date().toISOString().slice(0, 10);

  const filteredCards = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return cards.filter((card) => {
      const stackMatch = selected.length
        ? card.stack_tags.some((tag) => selected.includes(tag))
        : true;
      const queryMatch = normalized
        ? `${card.title} ${card.body} ${card.tags.join(" ")}`.toLowerCase().includes(normalized)
        : true;
      return stackMatch && queryMatch;
    });
  }, [cards, query, selected]);

  const visibleCards = useMemo(() => interleaveByStack(filteredCards), [filteredCards]);
  const bookmarkedCards = useMemo(() => Object.values(savedCardMap).reverse(), [savedCardMap]);

  useEffect(() => {
    const savedState = window.localStorage.getItem("devscroll-progress");
    if (savedState) {
      const progress = JSON.parse(savedState) as { date: string; viewed: number; streak: number };
      if (progress.date === today) {
        setViewedToday(progress.viewed);
        setStreak(progress.streak);
      } else {
        const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
        setViewedToday(0);
        setStreak(progress.date === yesterday ? progress.streak + 1 : 1);
      }
    }

    const savedPrefs = window.localStorage.getItem("devscroll-stacks");
    setSelected(savedPrefs ? (JSON.parse(savedPrefs) as string[]) : defaultStacks);

    const saved = window.localStorage.getItem("devscroll-saved-cards");
    const savedSnapshots = window.localStorage.getItem("devscroll-bookmarked-card-snapshots");
    const useful = window.localStorage.getItem("devscroll-useful-cards");
    setSavedIds(new Set(saved ? (JSON.parse(saved) as string[]) : []));
    setSavedCardMap(savedSnapshots ? (JSON.parse(savedSnapshots) as Record<string, DevCard>) : {});
    setUsefulIds(new Set(useful ? (JSON.parse(useful) as string[]) : []));
  }, [today]);

  useEffect(() => {
    if (!auth.isLoaded || !auth.isSignedIn) {
      return;
    }
    let ignore = false;

    async function loadUserState() {
      const token = await auth.getToken();
      const [serverPrefs, serverBookmarks] = await Promise.all([getPreferences(token), getBookmarks(token)]);
      if (ignore) {
        return;
      }
      setSelected(serverPrefs);
      window.localStorage.setItem("devscroll-stacks", JSON.stringify(serverPrefs));

      const nextSavedCards = Object.fromEntries(serverBookmarks.map((card) => [card._id, card]));
      setSavedCardMap(nextSavedCards);
      setSavedIds(new Set(serverBookmarks.map((card) => card._id)));
    }

    loadUserState().catch(() => undefined);
    return () => {
      ignore = true;
    };
  }, [auth.getToken, auth.isLoaded, auth.isSignedIn]);

  useEffect(() => {
    window.localStorage.setItem(
      "devscroll-progress",
      JSON.stringify({ date: today, viewed: viewedToday, streak })
    );
  }, [streak, today, viewedToday]);

  useEffect(() => {
    window.localStorage.setItem("devscroll-saved-cards", JSON.stringify([...savedIds]));
  }, [savedIds]);

  useEffect(() => {
    window.localStorage.setItem("devscroll-bookmarked-card-snapshots", JSON.stringify(savedCardMap));
  }, [savedCardMap]);

  useEffect(() => {
    setSavedCardMap((current) => {
      let changed = false;
      const next = { ...current };
      for (const card of cards) {
        if (savedIds.has(card._id) && !next[card._id]) {
          next[card._id] = card;
          changed = true;
        }
      }
      return changed ? next : current;
    });
  }, [cards, savedIds]);

  useEffect(() => {
    window.localStorage.setItem("devscroll-useful-cards", JSON.stringify([...usefulIds]));
  }, [usefulIds]);

  useEffect(() => {
    let ignore = false;
    setIsLoading(true);
    getFeed(selected)
      .then(async (nextCards) => {
        if (ignore) {
          return;
        }
        if (selected.length && nextCards.length === 0) {
          const allCards = await getFeed([]);
          if (!ignore) {
            setSelected([]);
            window.localStorage.setItem("devscroll-stacks", JSON.stringify([]));
            setCards(allCards);
          }
          return;
        }
        setCards(nextCards);
      })
      .finally(() => {
        if (!ignore) {
          setIsLoading(false);
        }
      });
    return () => {
      ignore = true;
    };
  }, [selected]);

  function toggleStack(stack: string) {
    setSelected((current) => {
      const next = current.includes(stack)
        ? current.filter((item) => item !== stack)
        : [...current, stack];
      window.localStorage.setItem("devscroll-stacks", JSON.stringify(next));
      auth.getToken().then((token) => savePreferences(next, token)).catch(() => undefined);
      return next;
    });
  }

  function clearStacks() {
    setSelected([]);
    window.localStorage.setItem("devscroll-stacks", JSON.stringify([]));
    auth.getToken().then((token) => savePreferences([], token)).catch(() => undefined);
  }

  function handleAction(card: DevCard, action: "save" | "useful" | "skip") {
    startTransition(() => {
      if (action === "save") {
        const wasSaved = savedIds.has(card._id);
        setSavedIds((current) => {
          const next = new Set(current);
          if (next.has(card._id)) {
            next.delete(card._id);
          } else {
            next.add(card._id);
          }
          return next;
        });
        if (wasSaved) {
          setSavedCardMap((current) => {
            const next = { ...current };
            delete next[card._id];
            return next;
          });
          setCards((current) =>
            current.map((item) =>
              item._id === card._id
                ? { ...item, stats: { ...item.stats, saves: Math.max(0, item.stats.saves - 1) } }
                : item
            )
          );
          recordAction(card._id, "unsave").catch(() => undefined);
          auth.getToken().then((token) => removeBookmark(card._id, token)).catch(() => undefined);
          return;
        }
        const savedCard = { ...card, stats: { ...card.stats, saves: card.stats.saves + 1 } };
        setSavedCardMap((current) => ({ ...current, [card._id]: savedCard }));
        setCards((current) =>
          current.map((item) => (item._id === card._id ? savedCard : item))
        );
        const topic = card.stack_tags[0] ?? card.tags[0] ?? "developer";
        const raw = window.localStorage.getItem("devscroll-saves-by-topic");
        const saves = raw ? (JSON.parse(raw) as Record<string, number>) : {};
        saves[topic] = (saves[topic] ?? 0) + 1;
        window.localStorage.setItem("devscroll-saves-by-topic", JSON.stringify(saves));
        if (saves[topic] >= 5 && saves[topic] % 5 === 0) {
          setChallengeTopic(topic);
        }
        recordAction(card._id, action).catch(() => undefined);
        auth.getToken().then((token) => saveBookmark(savedCard, token)).catch(() => undefined);
        return;
      }

      if (action === "useful") {
        const wasUseful = usefulIds.has(card._id);
        setUsefulIds((current) => {
          const next = new Set(current);
          if (next.has(card._id)) {
            next.delete(card._id);
          } else {
            next.add(card._id);
          }
          return next;
        });
        if (wasUseful) {
          setSavedCardMap((current) => {
            if (!current[card._id]) {
              return current;
            }
            return {
              ...current,
              [card._id]: {
                ...current[card._id],
                stats: {
                  ...current[card._id].stats,
                  useful_votes: Math.max(0, current[card._id].stats.useful_votes - 1)
                }
              }
            };
          });
          setCards((current) =>
            current.map((item) =>
              item._id === card._id
                ? {
                    ...item,
                    stats: { ...item.stats, useful_votes: Math.max(0, item.stats.useful_votes - 1) }
                  }
                : item
            )
          );
          recordAction(card._id, "unuseful").catch(() => undefined);
          return;
        }
        setSavedCardMap((current) => {
          if (!current[card._id]) {
            return current;
          }
          return {
            ...current,
            [card._id]: {
              ...current[card._id],
              stats: {
                ...current[card._id].stats,
                useful_votes: current[card._id].stats.useful_votes + 1
              }
            }
          };
        });
        setCards((current) =>
          current.map((item) =>
            item._id === card._id
              ? { ...item, stats: { ...item.stats, useful_votes: item.stats.useful_votes + 1 } }
              : item
          )
        );
        recordAction(card._id, action).catch(() => undefined);
        return;
      }

      setViewedToday((current) => current + 1);
      setSavedCardMap((current) => {
        if (!current[card._id]) {
          return current;
        }
        return {
          ...current,
          [card._id]: {
            ...current[card._id],
            stats: { ...current[card._id].stats, skips: current[card._id].stats.skips + 1 }
          }
        };
      });
      setCards((current) => {
        const withoutCard = current.filter((item) => item._id !== card._id);
        const updatedCard = { ...card, stats: { ...card.stats, skips: card.stats.skips + 1 } };
        return [...withoutCard, updatedCard];
      });
      recordAction(card._id, action).catch(() => undefined);
    });
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/">
          <span className="brand-mark">
            <Code2 aria-hidden="true" size={18} />
          </span>
          <span>DevScroll</span>
        </a>
        <button className="streak-button" type="button">
          <Flame aria-hidden="true" size={17} />
          <span>{streak}</span>
        </button>
        <AuthControls />
      </header>

      <section className="control-panel">
        <div className="hero-copy">
          <span className="eyebrow">Daily micro-knowledge</span>
          <h1>Developer feed</h1>
          <p>Short, sourced cards from your stack. Save what matters, skip the rest.</p>
        </div>
        <label className="search-box">
          <Search aria-hidden="true" size={18} />
          <input
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search tips, gotchas, CLI..."
            type="search"
            value={query}
          />
        </label>
      </section>

      <StackPicker onClear={clearStacks} onToggle={toggleStack} selected={selected} stacks={stacks} />

      <section className="progress-strip" aria-label="Daily progress">
        <span>{viewedToday} viewed today</span>
        <span>{isLoading ? "Loading cards" : `${filteredCards.length} loaded`}</span>
      </section>

      <BookmarkShelf cards={bookmarkedCards} onRemove={(card) => handleAction(card, "save")} />

      <section className="feed-layout" aria-label="DevScroll feed">
        <div className="section-heading">
          <div>
            <span className="eyebrow dark">Distilled knowledge</span>
            <h2>Tips and best practices</h2>
          </div>
          <Lightbulb aria-hidden="true" size={20} />
        </div>
        <div className="content-grid">
          <section className="tips-panel" aria-label="Tips and best practices">
            <div className="feed-rail">
              {visibleCards.map((card) => (
                <Card
                  card={card}
                  isSaved={savedIds.has(card._id)}
                  isUseful={usefulIds.has(card._id)}
                  key={card._id}
                  onAction={(action) => handleAction(card, action)}
                />
              ))}
              {filteredCards.length === 0 ? (
                <div className="empty-state">
                  <h2>{isLoading ? "Loading cards..." : "No cards in this slice."}</h2>
                  <p>Clear the search or add another stack to keep the feed useful.</p>
                </div>
              ) : null}
            </div>
          </section>

          <BlogCatalogue cards={visibleCards} />
        </div>
      </section>
      <ChallengeModal
        onClose={() => setChallengeTopic(null)}
        open={Boolean(challengeTopic)}
        topic={challengeTopic ?? ""}
      />
    </main>
  );
}

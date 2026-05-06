import { stacks } from "@/lib/stack-data";
import type { DevCard } from "@/types/card";

const rawApiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
const API_URL = rawApiUrl.startsWith("http") ? rawApiUrl : `https://${rawApiUrl}`;

export { stacks };

function authHeaders(token?: string | null): HeadersInit {
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function getFeed(selectedStacks: string[]): Promise<DevCard[]> {
  const params = new URLSearchParams({ page_size: "100" });
  if (selectedStacks.length) {
    params.set("stacks", selectedStacks.join(","));
  }
  try {
    const response = await fetch(`${API_URL}/feed?${params.toString()}`, {
      cache: "no-store"
    });
    if (!response.ok) {
      throw new Error(`Feed request failed: ${response.status}`);
    }
    const data = (await response.json()) as { cards: DevCard[] };
    return data.cards;
  } catch {
    return [
      {
        _id: "offline-contextvars",
        title: "Use contextvars for request-scoped Python state",
        body: "Thread locals break down once async tasks share an event loop. contextvars keeps request IDs, tenants, and auth context scoped to the current async flow without passing plumbing through every function.",
        code_snippet: "request_id = ContextVar('request_id')\nrequest_id.set(header_id)\nlogger.info(request_id.get())",
        tags: ["async", "observability"],
        stack_tags: ["python", "fastapi"],
        difficulty: "intermediate",
        card_type: "pattern",
        source_url: "https://docs.python.org/3/library/contextvars.html",
        source_name: "Python docs",
        published_at: "2026-02-03",
        stats: { saves: 18, useful_votes: 42, skips: 3 }
      }
    ];
  }
}

export async function recordAction(
  cardId: string,
  action: "save" | "unsave" | "useful" | "unuseful" | "skip"
) {
  const response = await fetch(`${API_URL}/cards/${cardId}/${action}`, { method: "POST" });
  if (!response.ok) {
    throw new Error(`Action request failed: ${response.status}`);
  }
}

export async function getPreferences(token?: string | null): Promise<string[]> {
  try {
    const response = await fetch(`${API_URL}/user/preferences`, {
      cache: "no-store",
      headers: authHeaders(token)
    });
    if (!response.ok) {
      throw new Error("Preference request failed");
    }
    const data = (await response.json()) as { stacks: string[] };
    return data.stacks;
  } catch {
    return [];
  }
}

export async function savePreferences(stacks: string[], token?: string | null) {
  await fetch(`${API_URL}/user/preferences`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...authHeaders(token) },
    body: JSON.stringify({ stacks })
  });
}

export async function getBookmarks(token?: string | null): Promise<DevCard[]> {
  try {
    const response = await fetch(`${API_URL}/user/bookmarks`, {
      cache: "no-store",
      headers: authHeaders(token)
    });
    if (!response.ok) {
      throw new Error("Bookmark request failed");
    }
    const data = (await response.json()) as { cards: DevCard[] };
    return data.cards;
  } catch {
    return [];
  }
}

export async function saveBookmark(card: DevCard, token?: string | null) {
  await fetch(`${API_URL}/user/bookmarks/${card._id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...authHeaders(token) },
    body: JSON.stringify(card)
  });
}

export async function removeBookmark(cardId: string, token?: string | null) {
  await fetch(`${API_URL}/user/bookmarks/${cardId}`, {
    method: "DELETE",
    headers: authHeaders(token)
  });
}

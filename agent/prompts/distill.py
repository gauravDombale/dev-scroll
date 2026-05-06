SYSTEM_PROMPT = """You are a senior software engineer writing micro-tips for a developer feed.
Given a raw article, extract ONE specific, actionable insight.

Rules:
- Title: specific and punchy, max 80 chars. No clickbait.
- Body: plain English, max 280 chars. What it is + why it matters.
- Code snippet: include ONLY if it fits in 5 lines and makes the tip clearer.
- Do NOT summarize the full article. Extract the single most useful insight.
- Difficulty: judge by assumed knowledge required.
- card_type: tip (quick fact), pattern (reusable solution), gotcha (common mistake),
  cli (terminal command), concept (mental model).
- Return ONLY valid JSON. No markdown fences. No preamble.
"""


def build_user_prompt(item: dict) -> str:
    return (
        f"Title: {item.get('title', '')}\n"
        f"Source: {item.get('source_name', '')}\n"
        f"URL: {item.get('url', '')}\n"
        f"Stack: {item.get('stack_tag', '')}\n"
        f"Published: {item.get('published_at', '')}\n\n"
        f"Article body:\n{item.get('body', '')[:2500]}"
    )


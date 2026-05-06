import * as vscode from "vscode";

type DevCard = {
  _id: string;
  title: string;
  body: string;
  code_snippet?: string | null;
  stack_tags: string[];
  source_name: string;
  source_url: string;
};

class DevScrollProvider implements vscode.WebviewViewProvider {
  private view?: vscode.WebviewView;
  private timer?: NodeJS.Timeout;
  private currentIndex = 0;

  constructor(private readonly context: vscode.ExtensionContext) {}

  resolveWebviewView(view: vscode.WebviewView) {
    this.view = view;
    view.webview.options = { enableScripts: true };
    view.webview.onDidReceiveMessage((message) => {
      if (message?.type === "refresh") {
        this.refresh();
      }
    });
    this.refresh();
    this.schedule();
  }

  dispose() {
    if (this.timer) {
      clearInterval(this.timer);
    }
  }

  private schedule() {
    const minutes = vscode.workspace.getConfiguration("devscroll").get<number>("refreshMinutes", 30);
    if (this.timer) {
      clearInterval(this.timer);
    }
    this.timer = setInterval(() => this.refresh(), minutes * 60 * 1000);
  }

  private async refresh() {
    if (!this.view) {
      return;
    }
    this.view.webview.html = this.renderLoading();
    try {
      const cards = await this.fetchCards();
      const card = cards[this.currentIndex % Math.max(cards.length, 1)];
      this.currentIndex += 1;
      this.view.webview.html = card ? this.renderCard(card) : this.renderEmpty();
    } catch (error) {
      this.view.webview.html = this.renderError(String(error));
    }
  }

  private async fetchCards(): Promise<DevCard[]> {
    const config = vscode.workspace.getConfiguration("devscroll");
    const apiUrl = config.get<string>("apiUrl", "http://localhost:8000").replace(/\/$/, "");
    const stacks = config.get<string[]>("stacks", []).join(",");
    const response = await fetch(`${apiUrl}/feed?stacks=${encodeURIComponent(stacks)}&page_size=20`);
    if (!response.ok) {
      throw new Error(`Feed request failed with ${response.status}`);
    }
    const data = (await response.json()) as { cards: DevCard[] };
    return data.cards;
  }

  private renderCard(card: DevCard) {
    const code = card.code_snippet ? `<pre>${escapeHtml(card.code_snippet)}</pre>` : "";
    return this.shell(`
      <span>${escapeHtml(card.stack_tags.join(" / "))}</span>
      <h1>${escapeHtml(card.title)}</h1>
      <p>${escapeHtml(card.body)}</p>
      ${code}
      <a href="${escapeHtml(card.source_url)}">${escapeHtml(card.source_name)}</a>
      <button id="refresh">Next card</button>
    `);
  }

  private renderLoading() {
    return this.shell("<p>Loading DevScroll...</p>");
  }

  private renderEmpty() {
    return this.shell("<h1>No cards</h1><p>Run the pipeline or change your stack filters.</p>");
  }

  private renderError(message: string) {
    return this.shell(`<h1>DevScroll unavailable</h1><p>${escapeHtml(message)}</p><button id="refresh">Retry</button>`);
  }

  private shell(content: string) {
    return `<!doctype html>
      <html>
        <head>
          <meta charset="UTF-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <style>
            body { padding: 16px; font-family: var(--vscode-font-family); line-height: 1.5; }
            h1 { font-size: 20px; line-height: 1.15; margin: 10px 0; }
            span { color: var(--vscode-descriptionForeground); font-size: 11px; text-transform: uppercase; }
            pre { overflow: auto; padding: 10px; border-radius: 6px; background: var(--vscode-textCodeBlock-background); }
            button { margin-top: 14px; padding: 8px 10px; border: 0; border-radius: 6px; color: var(--vscode-button-foreground); background: var(--vscode-button-background); }
            a { display: inline-block; margin-top: 12px; }
          </style>
        </head>
        <body>
          ${content}
          <script>
            const vscode = acquireVsCodeApi();
            document.getElementById('refresh')?.addEventListener('click', () => vscode.postMessage({ type: 'refresh' }));
          </script>
        </body>
      </html>`;
  }
}

export function activate(context: vscode.ExtensionContext) {
  const provider = new DevScrollProvider(context);
  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider("devscroll.cardView", provider),
    { dispose: () => provider.dispose() }
  );
}

export function deactivate() {}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}


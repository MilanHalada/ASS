import type { ConversationSnapshot } from "../../content/extractors/types";

function escapeHtml(input: string): string {
  return input
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function roleLabel(role: string): string {
  if (role === "user") return "User";
  if (role === "assistant") return "Assistant";
  if (role === "system") return "System";
  return "Unknown";
}

export function toHtml(snapshot: ConversationSnapshot): string {
  const blocks = snapshot.messages
    .map((message) => {
      const body = message.html || `<pre>${escapeHtml(message.text)}</pre>`;
      return `<section class="message message-${message.role}">
  <h3>${roleLabel(message.role)}</h3>
  <div class="message-body">${body}</div>
</section>`;
    })
    .join("\n");

  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>${escapeHtml(snapshot.title)}</title>
    <style>
      body { font-family: Arial, sans-serif; margin: 24px; line-height: 1.45; }
      h1 { font-size: 22px; margin-bottom: 4px; }
      .meta { color: #555; margin-bottom: 20px; }
      .message { border: 1px solid #ddd; border-radius: 8px; padding: 12px; margin: 0 0 12px; }
      .message-user { background: #f8fbff; }
      .message-assistant { background: #f7fff8; }
      .message h3 { margin-top: 0; }
      pre { white-space: pre-wrap; }
      code { background: #f0f0f0; padding: 0 4px; border-radius: 4px; }
    </style>
  </head>
  <body>
    <h1>${escapeHtml(snapshot.title)}</h1>
    <div class="meta">Source: ${escapeHtml(snapshot.source)} | Captured: ${escapeHtml(snapshot.capturedAt)}</div>
${blocks}
  </body>
</html>`;
}

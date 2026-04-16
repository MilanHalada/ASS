import type { ConversationSnapshot } from "../../content/extractors/types";

function roleLabel(role: string): string {
  if (role === "user") return "User";
  if (role === "assistant") return "Assistant";
  if (role === "system") return "System";
  return "Unknown";
}

export function toText(snapshot: ConversationSnapshot): string {
  const header = [`Title: ${snapshot.title}`, `Source: ${snapshot.source}`, `Captured: ${snapshot.capturedAt}`].join("\n");
  const body = snapshot.messages.map((message) => `${roleLabel(message.role)}:\n${message.text}`).join("\n\n");
  return `${header}\n\n${body}\n`;
}

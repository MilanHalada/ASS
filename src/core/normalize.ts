import type { ConversationSnapshot, ExtractedMessage } from "../content/extractors/types";

function normalizeWhitespace(input: string): string {
  return input.replace(/\r\n/g, "\n").replace(/[ \t]+\n/g, "\n").trim();
}

function normalizeMessage(message: ExtractedMessage): ExtractedMessage {
  return {
    role: message.role,
    text: normalizeWhitespace(message.text),
    html: message.html.trim()
  };
}

export function normalizeSnapshot(snapshot: ConversationSnapshot): ConversationSnapshot {
  return {
    ...snapshot,
    title: snapshot.title.trim(),
    messages: snapshot.messages.map(normalizeMessage).filter((message) => message.text.length > 0)
  };
}

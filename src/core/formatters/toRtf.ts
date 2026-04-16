import type { ConversationSnapshot } from "../../content/extractors/types";

function escapeRtf(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/\{/g, "\\{").replace(/\}/g, "\\}");
}

function inlineFromNode(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return escapeRtf(node.textContent ?? "");
  }
  if (!(node instanceof HTMLElement)) {
    return "";
  }

  const content = [...node.childNodes].map(inlineFromNode).join("");
  const tag = node.tagName.toLowerCase();
  if (tag === "strong" || tag === "b") return `\\b ${content}\\b0 `;
  if (tag === "em" || tag === "i") return `\\i ${content}\\i0 `;
  if (tag === "code") return `\\f1 ${content}\\f0 `;
  if (tag === "a") {
    const href = escapeRtf(node.getAttribute("href") || "");
    return `${content} (${href})`;
  }
  if (tag === "br") return "\\line ";
  return content;
}

function blockFromElement(element: Element): string {
  const tag = element.tagName.toLowerCase();
  if (tag === "ul" || tag === "ol") {
    const lines = [...element.querySelectorAll(":scope > li")].map((li, index) => {
      const bullet = tag === "ol" ? `${index + 1}. ` : "• ";
      return `${escapeRtf(bullet)}${[...li.childNodes].map(inlineFromNode).join("")}\\line `;
    });
    return lines.join("") + "\\line ";
  }
  return `${[...element.childNodes].map(inlineFromNode).join("")}\\line\\line `;
}

function htmlToRtf(html: string): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html || "", "text/html");
  const bodyBlocks = [...doc.body.children].map(blockFromElement).join("");
  if (bodyBlocks) return bodyBlocks;
  return `${escapeRtf(doc.body.textContent ?? "")}\\line\\line `;
}

function roleLabel(role: string): string {
  if (role === "user") return "User";
  if (role === "assistant") return "Assistant";
  if (role === "system") return "System";
  return "Unknown";
}

export function toRtf(snapshot: ConversationSnapshot): string {
  const header = `\\b ${escapeRtf(snapshot.title)}\\b0\\line Source: ${escapeRtf(snapshot.source)}\\line Captured: ${escapeRtf(snapshot.capturedAt)}\\line\\line `;
  const messages = snapshot.messages
    .map((message) => `\\b ${roleLabel(message.role)}:\\b0\\line ${htmlToRtf(message.html || message.text)}`)
    .join("\\line ");

  return `{\\rtf1\\ansi\\deff0{\\fonttbl{\\f0 Arial;}{\\f1 Consolas;}}${header}${messages}}`;
}

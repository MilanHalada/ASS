import type { MessageRole, SiteProfile } from "../types";

function inferGrokRole(node: HTMLElement): MessageRole {
  const parent = node.parentElement;
  // parent has item-start class
  if (parent?.classList.contains("items-start")) return 'assistant';
  // parent has item-end class
  if (parent?.classList.contains("items-end")) return 'user';
  return "unknown";
}

export const grokProfile: SiteProfile = {
  id: "grok",
  label: "Grok",
  hostPatterns: [/grok\.com$/],
  messageSelector: ".message-bubble",
  detectRole: inferGrokRole
};

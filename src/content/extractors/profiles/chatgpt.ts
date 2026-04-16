import type { MessageRole, SiteProfile } from "../types";

function inferRole(node: HTMLElement): MessageRole {
  const roleFromAttr = node.getAttribute("data-message-author-role");
  if (roleFromAttr === "user") return "user";
  if (roleFromAttr === "assistant") return "assistant";

  const text = node.textContent?.toLowerCase() ?? "";
  if (text.startsWith("you said")) return "user";
  return "assistant";
}

export const chatgptProfile: SiteProfile = {
  id: "chatgpt",
  label: "ChatGPT",
  hostPatterns: [/chatgpt\.com$/, /chat\.openai\.com$/],
  messageSelector: "[data-message-author-role], article[data-testid^='conversation-turn-']",
  detectRole: inferRole
};

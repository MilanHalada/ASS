import type { MessageRole, SiteProfile } from "../types";

  function inferGeminiRole(node: HTMLElement): MessageRole {
  // user-query-content element is user, response-container element is assistant
  if (node.tagName === "USER-QUERY-CONTENT") return "user";
  if (node.tagName === "RESPONSE-CONTAINER") return "assistant";
  return "unknown";
}

export const geminiProfile: SiteProfile = {
  id: "gemini",
  label: "Gemini",
  hostPatterns: [/gemini\.google\.com$/],
  messageSelector: "user-query-content, response-container",
  detectRole: inferGeminiRole
};

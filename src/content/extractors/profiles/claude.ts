import type { MessageRole, SiteProfile } from "../types";

function inferClaudeRole(node: HTMLElement): MessageRole {

  // .contents is assistant, .items-end is user
  if (node.classList.contains("contents")) return "assistant";
  if (node.classList.contains("items-end")) return "user";
  return "unknown";
}

export const claudeProfile: SiteProfile = {
  id: "claude",
  label: "Claude",
  hostPatterns: [/claude\.ai$/],
  messageSelector: ".group .items-end, .group .contents",
  detectRole: inferClaudeRole
};

import { extractMessages } from "./helpers";
import { chatgptProfile } from "./profiles/chatgpt";
import { claudeProfile } from "./profiles/claude";
import { geminiProfile } from "./profiles/gemini";
import { grokProfile } from "./profiles/grok";
import type { CaptureDebugInfo, ConversationSnapshot, SiteProfile } from "./types";

const profiles: SiteProfile[] = [chatgptProfile, geminiProfile, grokProfile, claudeProfile];

export function resolveProfile(hostname: string): SiteProfile | null {
  return profiles.find((profile) => profile.hostPatterns.some((pattern) => pattern.test(hostname))) ?? null;
}

export function captureConversation(): ConversationSnapshot {
  const profile = resolveProfile(window.location.hostname);
  if (!profile) {
    throw new Error(`Unsupported site: ${window.location.hostname}`);
  }

  const messages = extractMessages(profile);
  return {
    source: profile.id,
    capturedAt: new Date().toISOString(),
    title: document.title || `${profile.label} conversation`,
    messages
  };
}

export function getCaptureDebugInfo(): CaptureDebugInfo {
  const profile = resolveProfile(window.location.hostname);
  const selector = profile?.messageSelector ?? null;
  const rawNodeCount = selector ? document.querySelectorAll(selector).length : 0;
  const extractedMessageCount = profile ? extractMessages(profile).length : 0;

  return {
    hostname: window.location.hostname,
    url: window.location.href,
    profileId: profile?.id ?? null,
    profileLabel: profile?.label ?? null,
    selectorUsed: selector,
    rawNodeCount,
    extractedMessageCount,
    supportedProfiles: profiles.map((item) => item.id)
  };
}

export function listProfiles(): string[] {
  return profiles.map((profile) => profile.id);
}

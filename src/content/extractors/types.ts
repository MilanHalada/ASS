export type MessageRole = "user" | "assistant" | "system" | "unknown";

export interface ExtractedMessage {
  role: MessageRole;
  text: string;
  html: string;
}

export interface ConversationSnapshot {
  source: string;
  capturedAt: string;
  title: string;
  messages: ExtractedMessage[];
}

export interface CaptureDebugInfo {
  hostname: string;
  url: string;
  profileId: string | null;
  profileLabel: string | null;
  selectorUsed: string | null;
  rawNodeCount: number;
  extractedMessageCount: number;
  supportedProfiles: string[];
}

export interface SiteProfile {
  id: string;
  label: string;
  hostPatterns: RegExp[];
  messageSelector: string;
  detectRole: (node: HTMLElement) => MessageRole;
  extractHtml?: (node: HTMLElement) => string;
}

import type { CaptureDebugInfo, ConversationSnapshot } from "../content/extractors/types";

export type ExportFormat = "txt" | "html" | "rtf";
export type ExportDestination = "clipboard" | "download";

export interface ExportRequest {
  format: ExportFormat;
  destination: ExportDestination;
}

export interface PreparedPayload {
  format: ExportFormat;
  mimeType: string;
  extension: string;
  content: string;
}

export interface SnapshotResponse {
  ok: boolean;
  error?: string;
  snapshot?: ConversationSnapshot;
  debug?: CaptureDebugInfo;
}

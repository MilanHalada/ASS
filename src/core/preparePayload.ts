import type { ConversationSnapshot } from "../content/extractors/types";
import { toHtml } from "./formatters/toHtml";
import { toRtf } from "./formatters/toRtf";
import { toText } from "./formatters/toText";
import type { ExportFormat, PreparedPayload } from "./types";

export function preparePayload(snapshot: ConversationSnapshot, format: ExportFormat): PreparedPayload {
  if (format === "html") {
    return {
      format,
      extension: "html",
      mimeType: "text/html",
      content: toHtml(snapshot)
    };
  }
  if (format === "rtf") {
    return {
      format,
      extension: "rtf",
      mimeType: "application/rtf",
      content: toRtf(snapshot)
    };
  }
  return {
    format: "txt",
    extension: "txt",
    mimeType: "text/plain",
    content: toText(snapshot)
  };
}

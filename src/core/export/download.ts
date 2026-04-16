import type { PreparedPayload } from "../types";

function safeName(input: string): string {
  return input.replace(/[<>:"/\\|?*\x00-\x1f]/g, "_").slice(0, 80) || "conversation";
}

export async function saveAsDownload(payload: PreparedPayload, title: string): Promise<void> {
  // MV3 service workers do not provide URL.createObjectURL; use a data URL instead.
  const url = `data:${payload.mimeType};charset=utf-8,${encodeURIComponent(payload.content)}`;
  const filename = `${safeName(title)}-${Date.now()}.${payload.extension}`;
  await chrome.downloads.download({
    url,
    filename,
    saveAs: true
  });
}

import type { PreparedPayload } from "../types";

export async function copyToClipboard(payload: PreparedPayload): Promise<void> {
  await navigator.clipboard.writeText(payload.content);
}

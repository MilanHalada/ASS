import { captureConversation, getCaptureDebugInfo } from "./extractors/profile-registry";
import type { SnapshotResponse } from "../core/types";

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== "CAPTURE_CONVERSATION") {
    return;
  }

  try {
    const debugInfo = getCaptureDebugInfo();
    const snapshot = captureConversation();
    const response: SnapshotResponse = { ok: true, snapshot, debug: debugInfo };
    sendResponse(response);
  } catch (error) {
    const debugInfo = getCaptureDebugInfo();
    console.error("[AI Snapshot Saver] Content capture failed", {
      error: error instanceof Error ? error.message : String(error),
      debug: debugInfo
    });
    const response: SnapshotResponse = {
      ok: false,
      error: error instanceof Error ? error.message : "Unknown extraction error",
      debug: debugInfo
    };
    sendResponse(response);
  }

  return true;
});

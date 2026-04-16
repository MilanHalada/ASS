import { normalizeSnapshot } from "../core/normalize";
import { preparePayload } from "../core/preparePayload";
import { saveAsDownload } from "../core/export/download";
import type { ExportRequest, SnapshotResponse } from "../core/types";

const LAST_REQUEST_KEY = "lastExportRequest";
const OPEN_POPUP_MENU_ID = "open-ai-snapshot-popup";
const OFFSCREEN_DOCUMENT_PATH = "offscreen/offscreen.html";
let lastKnownWebTabId: number | null = null;

function logError(scope: string, details: Record<string, unknown>): void {
  console.error(`[AI Snapshot Saver] ${scope}`, details);
}

function getActiveTab(): Promise<chrome.tabs.Tab> {
  return new Promise(async (resolve, reject) => {
    const isWebTab = (tab: chrome.tabs.Tab | undefined): tab is chrome.tabs.Tab =>
      Boolean(tab?.id && tab.url && /^https?:\/\//.test(tab.url) && !tab.url.startsWith("chrome-extension://"));

    chrome.tabs.query({ active: true, currentWindow: true }, async (currentWindowTabs) => {
      const currentActive = currentWindowTabs[0];
      if (isWebTab(currentActive)) {
        lastKnownWebTabId = currentActive.id!;
        resolve(currentActive);
        return;
      }

      chrome.tabs.query({ active: true, lastFocusedWindow: true }, (focusedTabs) => {
        const focusedActive = focusedTabs[0];
        if (isWebTab(focusedActive)) {
          lastKnownWebTabId = focusedActive.id!;
          resolve(focusedActive);
          return;
        }

        if (lastKnownWebTabId) {
          chrome.tabs.get(lastKnownWebTabId, (tab) => {
            if (!chrome.runtime.lastError && isWebTab(tab)) {
              resolve(tab);
              return;
            }
            reject(new Error("No active supported web tab found. Focus ChatGPT/Gemini/Grok/Claude tab and retry."));
          });
          return;
        }

        reject(new Error("No active supported web tab found. Focus ChatGPT/Gemini/Grok/Claude tab and retry."));
      });
    });
  });
}

function canInjectIntoTab(tab: chrome.tabs.Tab): boolean {
  const url = tab.url ?? "";
  return /^https?:\/\//.test(url);
}

async function ensureContentScript(tab: chrome.tabs.Tab): Promise<void> {
  if (!tab.id || !canInjectIntoTab(tab)) {
    return;
  }
  await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    files: ["content.js"]
  });
}

function captureFromTab(tab: chrome.tabs.Tab): Promise<SnapshotResponse> {
  return new Promise((resolve) => {
    if (!tab.id) {
      resolve({ ok: false, error: "No active tab id found." });
      return;
    }
    chrome.tabs.sendMessage(tab.id, { type: "CAPTURE_CONVERSATION" }, (response: SnapshotResponse | undefined) => {
      if (chrome.runtime.lastError) {
        resolve({ ok: false, error: chrome.runtime.lastError.message });
        return;
      }
      resolve(response ?? { ok: false, error: "No response from page content script." });
    });
  });
}

function getStoredRequest(): Promise<ExportRequest> {
  return new Promise((resolve) => {
    chrome.storage.local.get([LAST_REQUEST_KEY], (result) => {
      const saved = result[LAST_REQUEST_KEY] as ExportRequest | undefined;
      if (saved?.format && saved?.destination) {
        resolve(saved);
        return;
      }
      resolve({ format: "txt", destination: "download" });
    });
  });
}

function setStoredRequest(request: ExportRequest): Promise<void> {
  return new Promise((resolve) => {
    chrome.storage.local.set({ [LAST_REQUEST_KEY]: request }, () => resolve());
  });
}

async function ensureOffscreenDocument(): Promise<void> {
  try {
    await chrome.offscreen.createDocument({
      url: OFFSCREEN_DOCUMENT_PATH,
      reasons: [chrome.offscreen.Reason.CLIPBOARD],
      justification: "Copy exported snapshots to clipboard."
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (!/single offscreen document|already exists/i.test(message)) {
      throw error;
    }
  }
}

function copyToClipboardInExtension(text: string): Promise<void> {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(
      {
        type: "OFFSCREEN_COPY_TO_CLIPBOARD",
        payload: { text }
      },
      (response: { ok?: boolean; error?: string } | undefined) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        if (!response?.ok) {
          reject(new Error(response?.error || "Offscreen clipboard copy failed."));
          return;
        }
        resolve();
      }
    );
  });
}

function copyToClipboardViaTabFallback(tabId: number, text: string): Promise<void> {
  return new Promise((resolve, reject) => {
    chrome.scripting.executeScript(
      {
        target: { tabId },
        func: (value: string) => {
          const textarea = document.createElement("textarea");
          textarea.value = value;
          textarea.setAttribute("readonly", "");
          textarea.style.position = "fixed";
          textarea.style.opacity = "0";
          textarea.style.pointerEvents = "none";
          document.body.appendChild(textarea);
          textarea.focus();
          textarea.select();
          const ok = document.execCommand("copy");
          textarea.remove();
          if (!ok) {
            throw new Error("execCommand(copy) returned false");
          }
        },
        args: [text]
      },
      () => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        resolve();
      }
    );
  });
}

async function copyToClipboard(tabId: number, text: string): Promise<void> {
  try {
    await ensureOffscreenDocument();
    await copyToClipboardInExtension(text);
  } catch (error) {
    logError("Offscreen clipboard failed, using tab fallback", {
      error: error instanceof Error ? error.message : String(error),
      tabId
    });
    await copyToClipboardViaTabFallback(tabId, text);
  }
}

async function prepareExport(tab: chrome.tabs.Tab, request: ExportRequest): Promise<{
  normalized: NonNullable<SnapshotResponse["snapshot"]>;
  prepared: ReturnType<typeof preparePayload>;
  debug: SnapshotResponse["debug"];
}> {
  let captureResult = await captureFromTab(tab);
  if (!captureResult.ok && /Receiving end does not exist/i.test(captureResult.error ?? "")) {
    await ensureContentScript(tab);
    captureResult = await captureFromTab(tab);
  }
  if (!captureResult.ok || !captureResult.snapshot) {
    throw new Error(
      captureResult.error ||
        "Failed to capture conversation. Open a supported chat page (ChatGPT, Gemini, Grok, Claude) and retry."
    );
  }

  const normalized = normalizeSnapshot(captureResult.snapshot);
  const prepared = preparePayload(normalized, request.format);
  return { normalized, prepared, debug: captureResult.debug };
}

async function executeSave(tab: chrome.tabs.Tab, request: ExportRequest): Promise<{
  snapshot: NonNullable<SnapshotResponse["snapshot"]>;
  debug: SnapshotResponse["debug"];
}> {
  if (!tab.id) {
    throw new Error("No active tab id found.");
  }

  const { normalized, prepared, debug } = await prepareExport(tab, request);
  if (request.destination === "clipboard") {
    await copyToClipboard(tab.id, prepared.content);
  } else {
    await saveAsDownload(prepared, normalized.title);
  }
  await setStoredRequest(request);
  return { snapshot: normalized, debug };
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: OPEN_POPUP_MENU_ID,
    title: "Open AI Snapshot Saver popup",
    contexts: ["action"]
  });
});

chrome.tabs.onActivated.addListener(({ tabId }) => {
  chrome.tabs.get(tabId, (tab) => {
    if (chrome.runtime.lastError) {
      return;
    }
    if (tab.url && /^https?:\/\//.test(tab.url) && !tab.url.startsWith("chrome-extension://")) {
      lastKnownWebTabId = tab.id ?? null;
    }
  });
});

chrome.contextMenus.onClicked.addListener((info) => {
  if (info.menuItemId !== OPEN_POPUP_MENU_ID) {
    return;
  }
  chrome.windows.create({
    url: chrome.runtime.getURL("popup/popup.html"),
    type: "popup",
    width: 420,
    height: 620
  });
});

chrome.action.onClicked.addListener(async (tab) => {
  try {
    const request = await getStoredRequest();
    await executeSave(tab, request);
    chrome.action.setBadgeText({ text: "OK", tabId: tab.id });
    chrome.action.setBadgeBackgroundColor({ color: "#16a34a", tabId: tab.id });
    setTimeout(() => {
      if (tab.id) chrome.action.setBadgeText({ text: "", tabId: tab.id });
    }, 2500);
  } catch (error) {
    logError("Action click save failed", {
      error: error instanceof Error ? error.message : String(error),
      tabId: tab.id ?? null,
      tabUrl: tab.url ?? null,
      tabTitle: tab.title ?? null
    });
    if (tab.id) {
      chrome.action.setBadgeText({ text: "ERR", tabId: tab.id });
      chrome.action.setBadgeBackgroundColor({ color: "#dc2626", tabId: tab.id });
      setTimeout(() => chrome.action.setBadgeText({ text: "", tabId: tab.id }), 3000);
    }
  }
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== "EXECUTE_SAVE" && message?.type !== "GET_LAST_SETTINGS" && message?.type !== "SET_LAST_SETTINGS") {
    return;
  }

  (async () => {
    try {
      if (message.type === "GET_LAST_SETTINGS") {
        const request = await getStoredRequest();
        sendResponse({ ok: true, settings: request });
        return;
      }
      if (message.type === "SET_LAST_SETTINGS") {
        const request = message.payload as ExportRequest;
        await setStoredRequest(request);
        sendResponse({ ok: true });
        return;
      }

      const request = message.payload as ExportRequest;
      const tab = await getActiveTab();
      const result = await executeSave(tab, request);
      sendResponse({
        ok: true,
        snapshot: result.snapshot,
        debug: result.debug
      });
    } catch (error) {
      logError("Popup-triggered save failed", {
        error: error instanceof Error ? error.message : String(error),
        messageType: message?.type ?? null,
        payload: message?.payload ?? null
      });
      sendResponse({
        ok: false,
        error: error instanceof Error ? error.message : "Unexpected export error."
      });
    }
  })();

  return true;
});

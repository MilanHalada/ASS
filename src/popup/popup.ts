import type { ExportDestination, ExportFormat } from "../core/types";

type LastSettingsResponse = {
  ok: boolean;
  settings?: { format: ExportFormat; destination: ExportDestination };
  error?: string;
};

type SaveSettingsResponse = {
  ok: boolean;
  error?: string;
};

const formatEl = document.querySelector<HTMLSelectElement>("#format");
const destinationEl = document.querySelector<HTMLSelectElement>("#destination");
const saveBtn = document.querySelector<HTMLButtonElement>("#saveBtn");
const statusEl = document.querySelector<HTMLDivElement>("#status");

if (!formatEl || !destinationEl || !saveBtn || !statusEl) {
  throw new Error("Popup UI not initialized.");
}
const ui = {
  formatEl,
  destinationEl,
  saveBtn,
  statusEl
};

function setStatus(text: string, level: "ok" | "error" | ""): void {
  ui.statusEl.textContent = text;
  ui.statusEl.className = level;
}

function requestSaveSettings(format: ExportFormat, destination: ExportDestination): Promise<SaveSettingsResponse> {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(
      {
        type: "SET_LAST_SETTINGS",
        payload: { format, destination }
      },
      (response: SaveSettingsResponse | undefined) => {
        if (chrome.runtime.lastError) {
          resolve({ ok: false, error: chrome.runtime.lastError.message });
          return;
        }
        resolve(response ?? { ok: false, error: "No response from background worker." });
      }
    );
  });
}

function requestLastSettings(): Promise<LastSettingsResponse> {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ type: "GET_LAST_SETTINGS" }, (response: LastSettingsResponse | undefined) => {
      if (chrome.runtime.lastError) {
        resolve({ ok: false, error: chrome.runtime.lastError.message });
        return;
      }
      resolve(response ?? { ok: false, error: "No settings response from background worker." });
    });
  });
}

async function initLastSettings(): Promise<void> {
  const response = await requestLastSettings();
  if (response.ok && response.settings) {
    ui.formatEl.value = response.settings.format;
    ui.destinationEl.value = response.settings.destination;
  }
}

ui.saveBtn.addEventListener("click", async () => {
  ui.saveBtn.disabled = true;
  setStatus("Saving settings...", "");

  try {
    const format = ui.formatEl.value as ExportFormat;
    const destination = ui.destinationEl.value as ExportDestination;
    const response = await requestSaveSettings(format, destination);
    if (!response.ok) {
      throw new Error(response.error || "Failed to save settings.");
    }
    setStatus("Settings saved. Left click now uses these options.", "ok");
    setTimeout(() => window.close(), 120);
  } catch (error) {
    setStatus(error instanceof Error ? error.message : "Unexpected error while saving settings.", "error");
  } finally {
    ui.saveBtn.disabled = false;
  }
});

void initLastSettings();

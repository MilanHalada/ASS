chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== "OFFSCREEN_COPY_TO_CLIPBOARD") {
    return;
  }

  (async () => {
    try {
      const text = String(message?.payload?.text ?? "");
      await navigator.clipboard.writeText(text);
      sendResponse({ ok: true });
    } catch (error) {
      sendResponse({
        ok: false,
        error: error instanceof Error ? error.message : "Clipboard write failed"
      });
    }
  })();

  return true;
});

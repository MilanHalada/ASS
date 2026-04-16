# AI Snapshot Saver

Chrome extension (Manifest V3) that captures full chat conversations from popular LLM apps and exports them to clipboard or download.

## Supported providers out of the box

- ChatGPT (`chatgpt.com`, `chat.openai.com`)
- Gemini (`gemini.google.com`)
- Grok (`grok.com`)
- Claude (`claude.ai`)

## Export options

- `txt` (default): role-labeled plain text (`User`, `Assistant`, etc.)
- `html`: keeps formatting in a styled document
- `rtf`: richer RTF conversion from extracted HTML (bold, italic, inline code, lists, links)

## Quick start

1. Install dependencies:
   - `npm install`
2. Build extension:
   - `npm run build`
3. In Chrome open `chrome://extensions`
4. Enable **Developer mode**
5. Click **Load unpacked** and choose `dist/`

## Usage

1. Open a supported conversation page.
2. Click extension icon.
3. Choose format (`txt`, `html`, `rtf`) and destination (`clipboard` or `download`).
4. (Optional) Enable **Debug mode** to inspect profile matching and extraction counts.
5. Click **Save snapshot**.

## Add a new platform in 5 steps

1. Create `src/content/extractors/profiles/<platform>.ts`.
2. Export a `SiteProfile` with:
   - `id`, `label`, `hostPatterns`
   - `messageSelector`
   - `detectRole(node)` (must map to `user` / `assistant` / etc.)
3. (Optional) provide `extractHtml(node)` if the default HTML capture is insufficient.
4. Register profile in `src/content/extractors/profile-registry.ts`.
5. Add host match in `manifest.json` (`host_permissions` and `content_scripts.matches`), then rebuild.

## Dev notes

- Source is TypeScript under `src/`.
- Build outputs extension files into `dist/`.
- Main entry points:
  - `src/content/main.ts`
  - `src/background/service-worker.ts`
  - `src/popup/popup.ts`

## Validation checklist

- [ ] ChatGPT snapshot: long thread, code blocks, links
- [ ] Gemini snapshot: mixed user/model turns
- [ ] Grok snapshot: long thread with markdown
- [ ] Claude snapshot: markdown lists/code
- [ ] `txt` to clipboard and download
- [ ] `html` to clipboard and download
- [ ] `rtf` to clipboard and download

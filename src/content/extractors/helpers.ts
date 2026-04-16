import type { ExtractedMessage, SiteProfile } from "./types";

function sanitizeHtml(html: string): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, "text/html");
  const blockedTags = ["script", "style", "iframe", "object", "embed", "svg", "noscript"];
  for (const tag of blockedTags) {
    doc.querySelectorAll(tag).forEach((node) => node.remove());
  }

  doc.querySelectorAll("*").forEach((el) => {
    [...el.attributes].forEach((attr) => {
      const name = attr.name.toLowerCase();
      if (name.startsWith("on")) {
        el.removeAttribute(attr.name);
      }
      if ((name === "href" || name === "src") && attr.value.trim().toLowerCase().startsWith("javascript:")) {
        el.removeAttribute(attr.name);
      }
    });
  });

  return doc.body.innerHTML.trim();
}

export function defaultExtractHtml(node: HTMLElement): string {
  return sanitizeHtml(node.innerHTML || node.textContent || "");
}

export function extractMessages(profile: SiteProfile): ExtractedMessage[] {
  const nodes = [...document.querySelectorAll<HTMLElement>(profile.messageSelector)];
  return nodes
    .map((node) => {
      const text = (node.innerText || node.textContent || "").trim();
      if (!text) {
        return null;
      }
      const html = profile.extractHtml ? profile.extractHtml(node) : defaultExtractHtml(node);
      return {
        role: profile.detectRole(node),
        text,
        html
      };
    })
    .filter((entry): entry is ExtractedMessage => Boolean(entry));
}

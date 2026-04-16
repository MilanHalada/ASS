import { cpSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import esbuild from "esbuild";

const watch = process.argv.includes("--watch");
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const dist = path.join(root, "dist");

mkdirSync(dist, { recursive: true });
mkdirSync(path.join(dist, "popup"), { recursive: true });
mkdirSync(path.join(dist, "offscreen"), { recursive: true });

cpSync(path.join(root, "manifest.json"), path.join(dist, "manifest.json"));
cpSync(path.join(root, "src", "popup", "popup.html"), path.join(dist, "popup", "popup.html"));
cpSync(path.join(root, "src", "offscreen", "offscreen.html"), path.join(dist, "offscreen", "offscreen.html"));

const common = {
  bundle: true,
  sourcemap: true,
  target: "chrome120",
  format: "iife",
  platform: "browser"
};

const builds = [
  {
    entryPoints: [path.join(root, "src", "background", "service-worker.ts")],
    outfile: path.join(dist, "background.js")
  },
  {
    entryPoints: [path.join(root, "src", "content", "main.ts")],
    outfile: path.join(dist, "content.js")
  },
  {
    entryPoints: [path.join(root, "src", "popup", "popup.ts")],
    outfile: path.join(dist, "popup", "popup.js")
  },
  {
    entryPoints: [path.join(root, "src", "offscreen", "offscreen.ts")],
    outfile: path.join(dist, "offscreen", "offscreen.js")
  }
];

for (const config of builds) {
  if (watch) {
    const ctx = await esbuild.context({ ...common, ...config });
    await ctx.watch();
  } else {
    await esbuild.build({ ...common, ...config });
  }
}

if (watch) {
  console.log("Watching for changes...");
}

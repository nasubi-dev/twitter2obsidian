#!/usr/bin/env node
// Builds the Chrome (Manifest V3) version from the Firefox (MV2) sources.
// manifest.json stays the Firefox one; this writes a converted copy to
// build/chrome/ and zips it to web-ext-artifacts/chrome/ for the Chrome Web Store.
//
//   node scripts/build-chrome.mjs
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "build", "chrome");
const zipDir = join(root, "web-ext-artifacts", "chrome");

// Files the extension needs at runtime (everything else is docs and tooling)
const FILES = ["background.js", "content.js", "options.html", "options.js", "icons", "_locales", "LICENSE"];

// Chrome caps the description at 132 characters; Firefox has no such limit.
const CHROME_DESCRIPTION = {
  en: "Unofficial. Save X (Twitter) posts with images, videos, articles and link cards to Obsidian via the Local REST API plugin.",
};

function toChromeManifest(firefox) {
  const isHost = (p) => p.includes("://");
  const manifest = {
    ...firefox,
    manifest_version: 3,
    permissions: firefox.permissions.filter((p) => !isHost(p)),
    host_permissions: firefox.permissions.filter(isHost),
    background: { service_worker: firefox.background.scripts[0] },
    options_ui: { page: firefox.options_ui.page, open_in_tab: false },
  };
  if (firefox.background.scripts.length !== 1) {
    throw new Error("Chrome's service worker takes one script; background.scripts has more");
  }
  // Firefox-only keys (gecko id, data_collection_permissions)
  delete manifest.browser_specific_settings;
  return manifest;
}

const firefox = JSON.parse(readFileSync(join(root, "manifest.json"), "utf8"));
const manifest = toChromeManifest(firefox);

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
for (const file of FILES) cpSync(join(root, file), join(outDir, file), { recursive: true });
writeFileSync(join(outDir, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");

for (const [locale, description] of Object.entries(CHROME_DESCRIPTION)) {
  const path = join(outDir, "_locales", locale, "messages.json");
  const messages = JSON.parse(readFileSync(path, "utf8"));
  messages.extDescription.message = description;
  writeFileSync(path, JSON.stringify(messages, null, 2) + "\n");
}
for (const locale of ["en", "ja"]) {
  const messages = JSON.parse(readFileSync(join(outDir, "_locales", locale, "messages.json"), "utf8"));
  const length = [...messages.extDescription.message].length;
  if (length > 132) throw new Error(`${locale} extDescription is ${length} characters (Chrome allows 132)`);
}

mkdirSync(zipDir, { recursive: true });
const zipPath = join(zipDir, `twitter2obsidian-${manifest.version}.zip`);
rmSync(zipPath, { force: true });
execFileSync("zip", ["-qrX", zipPath, ".", "-x", "*.DS_Store"], { cwd: outDir });
console.log(`Chrome build: ${outDir}`);
console.log(`Chrome zip:   ${zipPath}`);

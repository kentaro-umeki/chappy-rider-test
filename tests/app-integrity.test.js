"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");

const html = fs.readFileSync("index.html", "utf8");
const game = fs.readFileSync("js/main.js", "utf8");
const manifest = JSON.parse(fs.readFileSync("manifest.json", "utf8"));
const htmlIds = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]));
const referencedIds = [...new Set([...game.matchAll(/\$\("([^"]+)"\)/g)].map(match => match[1]))];

for (const id of referencedIds) {
  assert.ok(htmlIds.has(id), "JavaScript references a missing HTML element: " + id);
}

for (const asset of ["./style.css", "./manifest.json", "./js/main.js", "./service-worker.js"]) {
  const localPath = asset.replace(/^\.\//, "");
  assert.ok(fs.existsSync(localPath), "required app asset must exist: " + asset);
}

assert.equal(manifest.name, "CHAPPY RIDER", "manifest app name must match");
assert.equal(manifest.short_name, "CHAPPY RIDER", "manifest short name must match");
assert.equal(manifest.display, "standalone", "PWA must use standalone display mode");
assert.equal(manifest.start_url, "./", "PWA start URL must remain at app root");

for (const icon of manifest.icons) {
  assert.ok(fs.existsSync(icon.src.replace(/^\.\//, "")), "manifest icon must exist: " + icon.src);
}

assert.ok(html.includes('<script src="./js/main.js"></script>'),
  "HTML must load the game JavaScript");
assert.ok(html.includes('navigator.serviceWorker.register("./service-worker.js")'),
  "HTML must register the service worker");

console.log("Application integrity checks passed.");

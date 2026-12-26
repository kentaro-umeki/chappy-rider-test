"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");

const worker = fs.readFileSync("service-worker.js", "utf8");
const html = fs.readFileSync("index.html", "utf8");
const manifest = JSON.parse(fs.readFileSync("manifest.json", "utf8"));
const cacheMatch = worker.match(/const CACHE="([^"]+)"/);
assert.ok(cacheMatch, "service worker cache name must exist");
assert.ok(cacheMatch[1].endsWith("v2.6.7"), "cache must use current version");

const fileList = worker.match(/const FILES=\[([^\]]*)\]/);
assert.ok(fileList, "precache file list must exist");
const files = [...fileList[1].matchAll(/"([^"]+)"/g)].map(match => match[1]);
assert.ok(files.length > 0, "precache list must not be empty");
for (const file of files) {
  const localPath = file.replace(/^\.\//, "") || ".";
  assert.ok(fs.existsSync(localPath), "precache resource must exist: " + file);
}

assert.ok(html.includes('href="./manifest.json"'), "HTML must link the web app manifest");
assert.ok(html.includes('navigator.serviceWorker.register("./service-worker.js")'),
  "HTML must register the service worker");
assert.equal(manifest.start_url, "./", "manifest start URL must remain in scope");
assert.equal(manifest.scope, "./", "manifest scope must include app assets");
assert.ok(manifest.icons.every(icon => fs.existsSync(icon.src.replace(/^\.\//, ""))),
  "all manifest icons must exist");

assert.match(worker, /request\.method!=="GET"\|\|url\.origin!==self\.location\.origin/,
  "service worker must leave non-GET and cross-origin requests untouched");
assert.ok(worker.includes('const fallbackUrl=new URL("./index.html",self.location.href||self.location.origin+"/").href;') &&
  worker.includes("const fallback=await caches.match(fallbackUrl);"),
  "offline navigation must resolve and use the cached app shell URL");
assert.match(worker, /await self\.clients\.claim\(\)/,
  "activation must wait for clients.claim()");
assert.match(worker, /key\.startsWith\("chappy-rider-"\)&&key!==CACHE/,
  "activation must remove only older app caches");

console.log("PWA and offline resource checks passed.");

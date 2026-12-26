"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

(async () => {
  const source = fs.readFileSync("service-worker.js", "utf8");
  const listeners = {};
  const cacheNames = ["chappy-rider-old", "unrelated-cache"];
  const cacheData = new Map();
  let skipWaitingCalled = false;
  let clientsClaimed = false;
  let failCachePut = false;
  let networkFails = false;
  let networkCalls = 0;

  const cache = {
    async addAll(files) { this.precached = files; },
    async match(request) {
      const key = typeof request === "string" ? request : request.url;
      return cacheData.get(key) || null;
    },
    async put(request, response) {
      if (failCachePut) throw new Error("quota exceeded");
      cacheData.set(request.url, response);
    }
  };
  const caches = {
    async open(name) {
      cacheNames.push(name);
      return cache;
    },
    async keys() { return [...new Set(cacheNames)]; },
    async delete(name) {
      const index = cacheNames.indexOf(name);
      if (index >= 0) cacheNames.splice(index, 1);
      return true;
    },
    async match(request) { return cache.match(request); }
  };
  const self = {
    location: { origin: "https://example.test" },
    clients: { async claim() { clientsClaimed = true; } },
    addEventListener(type, callback) { listeners[type] = callback; },
    skipWaiting() { skipWaitingCalled = true; }
  };
  const context = {
    self, caches,
    URL,
    Response: { error() { return { isError: true }; } },
    fetch: async request => {
      networkCalls++;
      if (networkFails) throw new Error("offline");
      return { ok: true, url: request.url, fromNetwork: true, clone() { return this; } };
    },
    Promise
  };
  vm.runInNewContext(source, context, { filename: "service-worker.js" });

  let installPromise;
  listeners.install({ waitUntil(promise) { installPromise = promise; } });
  assert.equal(skipWaitingCalled, true, "install should request immediate activation");
  await installPromise;
  assert.deepEqual(Array.from(cache.precached), [
    "./", "./index.html", "./style.css", "./manifest.json",
    "./js/main.js", "./js/collision.js", "./assets/icons/icon-192.png", "./assets/icons/icon-512.png"
  ], "install should precache the complete app shell");

  let activatePromise;
  listeners.activate({ waitUntil(promise) { activatePromise = promise; } });
  await activatePromise;
  assert.equal(clientsClaimed, true, "activation should claim existing clients");
  assert.equal(cacheNames.includes("chappy-rider-old"), false,
    "activation should remove old app caches");
  assert.equal(cacheNames.includes("unrelated-cache"), true,
    "activation must preserve unrelated caches");

  const dispatchFetch = async request => {
    let responsePromise;
    let handled = false;
    listeners.fetch({
      request,
      respondWith(promise) { handled = true; responsePromise = promise; }
    });
    return { handled, response: responsePromise ? await responsePromise : null };
  };

  const external = await dispatchFetch({
    method: "GET", url: "https://cdn.example.test/font.woff2"
  });
  assert.equal(external.handled, false, "cross-origin requests should bypass the worker");

  const post = await dispatchFetch({
    method: "POST", url: "https://example.test/api"
  });
  assert.equal(post.handled, false, "non-GET requests should bypass the worker");

  const online = await dispatchFetch({
    method: "GET", url: "https://example.test/assets/new.js", mode: "no-cors"
  });
  assert.equal(online.handled, true, "same-origin GET should be handled");
  assert.equal(online.response.fromNetwork, true, "uncached resources should use network");
  assert.equal(await cache.match("https://example.test/assets/new.js") !== null, true,
    "successful network responses should be cached");

  failCachePut = true;
  const cacheFailure = await dispatchFetch({
    method: "GET", url: "https://example.test/assets/cache-fail.js", mode: "no-cors"
  });
  assert.equal(cacheFailure.response.fromNetwork, true,
    "cache write failures must not discard successful network responses");
  failCachePut = false;

  networkFails = true;
  cacheData.set("https://example.test/index.html", { fromCache: true });
  const navigation = await dispatchFetch({
    method: "GET", url: "https://example.test/game/route", mode: "navigate"
  });
  assert.equal(navigation.response.fromCache, true,
    "offline navigation should fall back to cached app shell");

  const missingAsset = await dispatchFetch({
    method: "GET", url: "https://example.test/assets/missing.js", mode: "no-cors"
  });
  assert.equal(missingAsset.response.isError, true,
    "offline uncached non-navigation requests should return an error response");

  console.log("Service Worker lifecycle and fetch behavior checks passed.");
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});

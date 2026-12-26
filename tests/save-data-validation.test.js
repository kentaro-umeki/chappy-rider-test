"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const html = fs.readFileSync("index.html", "utf8");
const source = fs.readFileSync("js/main.js", "utf8");
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);

class FakeElement {
  constructor(id) {
    this.id = id;
    this.textContent = "";
    this.dataset = {};
    this.attributes = {};
    this.classList = { add() {}, remove() {}, toggle() {}, contains() { return false; } };
  }
  addEventListener() {}
  setAttribute(name, value) { this.attributes[name] = value; }
  getContext() {
    return new Proxy({}, {
      get(target, key) { return key in target ? target[key] : (target[key] = () => {}); },
      set(target, key, value) { target[key] = value; return true; }
    });
  }
}

function boot(saved = {}) {
  const elements = new Map(ids.map(id => [id, new FakeElement(id)]));
  const values = new Map(Object.entries(saved));
  const document = {
    hidden: false,
    getElementById(id) {
      assert.ok(elements.has(id), "missing element: " + id);
      return elements.get(id);
    },
    addEventListener() {}
  };
  const window = {
    localStorage: {
      getItem(key) { return values.has(key) ? values.get(key) : null; },
      setItem(key, value) { values.set(key, String(value)); },
      removeItem(key) { values.delete(key); }
    }
  };
  const context = {
    window, document, navigator: { vibrate() {} },
    performance: { now: () => 1000 },
    requestAnimationFrame: () => 1,
    cancelAnimationFrame() {},
    HTMLElement: FakeElement,
    console, Math, Number, String, JSON, Set, Array, Object
  };
  vm.runInNewContext(source, context, { filename: "js/main.js" });
  return elements;
}

let elements = boot({
  chappyRiderUnlocked: "{broken json",
  chappyRiderBike: "road",
  chappyRiderCoins: "-50",
  chappyRiderBest: "12.5"
});
assert.equal(elements.get("redStatus").textContent.startsWith("✓ 使用中"), true,
  "corrupt unlock JSON must safely fall back to the free red bike");
assert.equal(elements.get("walletCoins").textContent, 0,
  "negative coin values must be rejected");
assert.equal(elements.get("bestScore").textContent, 12,
  "fractional best scores must be floored to a whole number");

elements = boot({
  chappyRiderUnlocked: '{"red":true,"road":true}',
  chappyRiderBike: "road",
  chappyRiderCoins: "999",
  chappyRiderBest: "500"
});
assert.equal(elements.get("redStatus").textContent.startsWith("✓ 使用中"), true,
  "non-array unlock data must fall back safely");
assert.equal(elements.get("roadStatus").textContent.startsWith("🔒 未解放"), true,
  "unowned bike selection must not be trusted");

elements = boot({
  chappyRiderUnlocked: '["red","blue","blue","unknown","road"]',
  chappyRiderBike: "road",
  chappyRiderCoins: "25",
  chappyRiderBest: "100"
});
assert.equal(elements.get("roadStatus").textContent.startsWith("✓ 使用中"), true,
  "valid owned bike selection must be restored");
assert.equal(elements.get("blueStatus").textContent.startsWith("🔒 未解放"), false,
  "valid owned bikes must remain unlocked");

console.log("Saved game data validation checks passed.");

"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const html = fs.readFileSync("index.html", "utf8");
const source = fs.readFileSync("js/main.js", "utf8");
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);

class FakeElement {
  constructor(id, tagName) {
    this.id = id;
    this.tagName = tagName.toUpperCase();
    this.textContent = "";
    this.dataset = {};
    this.attributes = {};
    this.listeners = {};
    this.classes = new Set();
    this.classList = {
      add: name => this.classes.add(name),
      remove: name => this.classes.delete(name),
      toggle: (name, force) => {
        const enabled = force === undefined ? !this.classes.has(name) : force;
        if (enabled) this.classes.add(name);
        else this.classes.delete(name);
        return enabled;
      },
      contains: name => this.classes.has(name)
    };
  }
  addEventListener(type, callback) {
    (this.listeners[type] ||= []).push(callback);
  }
  setAttribute(name, value) { this.attributes[name] = value; }
  closest(selector) {
    return selector.split(",").some(name => name.trim().toUpperCase() === this.tagName) ? this : null;
  }
  getContext() {
    return new Proxy({}, {
      get(target, key) {
        if (!(key in target)) target[key] = () => {};
        return target[key];
      },
      set(target, key, value) { target[key] = value; return true; }
    });
  }
}

const elements = new Map(ids.map(id => {
  const match = html.match(new RegExp("<([a-zA-Z0-9]+)[^>]*\\bid=\"" + id + "\""));
  assert.ok(match, "HTML tag must be found for " + id);
  return [id, new FakeElement(id, match[1])];
}));
const docEvents = {};
const document = {
  hidden: false,
  getElementById(id) {
    assert.ok(elements.has(id), "missing element requested: " + id);
    return elements.get(id);
  },
  addEventListener(type, callback) {
    (docEvents[type] ||= []).push(callback);
  }
};

let nextFrame = 1;
const frames = new Map();
const window = {
  localStorage: {
    getItem() { return null; },
    setItem() {},
    removeItem() {}
  }
};
const context = {
  window, document, navigator: { vibrate() {} },
  performance: { now: () => 1000 },
  requestAnimationFrame(callback) {
    const id = nextFrame++;
    frames.set(id, callback);
    return id;
  },
  cancelAnimationFrame(id) { frames.delete(id); },
  HTMLElement: FakeElement,
  console, Math, Number, String, JSON, Set, Array, Object
};

vm.runInNewContext(source, context, { filename: "js/main.js" });

const fireKey = (code, target = elements.get("game")) => {
  let prevented = false;
  const event = {
    code, target,
    preventDefault() { prevented = true; }
  };
  for (const handler of docEvents.keydown || []) handler(event);
  return prevented;
};
const fireVisibility = () => {
  for (const handler of docEvents.visibilitychange || []) handler();
};

elements.get("startBtn").onclick();
assert.equal(frames.size, 1, "game start should schedule one frame");

assert.equal(fireKey("Space"), true, "Space should be consumed for game jump");
assert.equal(fireKey("ArrowUp"), true, "ArrowUp should be consumed for game jump");
assert.equal(fireKey("Space", elements.get("startBtn")), false,
  "keyboard input on a native button must not be hijacked");

assert.equal(fireKey("Escape"), true, "Escape should pause the game");
assert.equal(frames.size, 0, "Escape pause should cancel animation frame");
assert.equal(elements.get("pauseScreen").classList.contains("hidden"), false,
  "pause overlay should become visible");

assert.equal(fireKey("Escape"), true, "Escape should resume from pause");
assert.equal(frames.size, 1, "Escape resume should schedule one frame");

document.hidden = true;
fireVisibility();
assert.equal(frames.size, 0, "backgrounding should cancel animation frame");
assert.equal(elements.get("pauseScreen").classList.contains("hidden"), false,
  "backgrounding should show pause overlay");

console.log("Keyboard, focus and visibility regression checks passed.");

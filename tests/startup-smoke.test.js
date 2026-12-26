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
  closest() { return null; }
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

const elements = new Map(ids.map(id => [id, new FakeElement(id)]));
const documentListeners = {};
const document = {
  hidden: false,
  getElementById(id) {
    assert.ok(elements.has(id), "missing element requested at runtime: " + id);
    return elements.get(id);
  },
  addEventListener(type, callback) {
    (documentListeners[type] ||= []).push(callback);
  }
};

let nextFrame = 1;
const frames = new Map();
const window = {
  localStorage: {
    values: new Map([
      ["chappyRiderMuted", "true"],
      ["chappyRiderVibration", "false"]
    ]),
    getItem(key) { return this.values.has(key) ? this.values.get(key) : null; },
    setItem(key, value) { this.values.set(key, String(value)); },
    removeItem(key) { this.values.delete(key); }
  },
  AudioContext: undefined
};
const navigator = { vibrate() {} };
const context = {
  window,
  document,
  navigator,
  performance: { now: () => 1000 },
  requestAnimationFrame(callback) {
    const id = nextFrame++;
    frames.set(id, callback);
    return id;
  },
  cancelAnimationFrame(id) { frames.delete(id); },
  HTMLElement: FakeElement,
  console,
  Math,
  Number,
  String,
  JSON,
  Set,
  Array,
  Object
};

vm.runInNewContext(source, context, { filename: "js/main.js" });

assert.equal(typeof elements.get("startBtn").onclick, "function",
  "start button must receive a click handler");
assert.equal(typeof elements.get("pauseBtn").onclick, "function",
  "pause button must receive a click handler");
assert.equal(typeof elements.get("retryBtn").onclick, "function",
  "retry button must receive a click handler");
assert.equal(typeof elements.get("bikeRoad").onclick, "function",
  "garage bike buttons must receive click handlers");
assert.equal(elements.get("soundBtn").textContent, "🔇",
  "saved muted preference must be restored on startup");
assert.equal(elements.get("soundBtn").attributes["aria-label"], "効果音をオンにする",
  "sound control must expose the action that will occur");
assert.equal(elements.get("vibeBtn").textContent, "📴",
  "saved vibration-off preference must be restored on startup");
assert.equal(elements.get("vibeBtn").attributes["aria-label"], "振動をオンにする",
  "vibration control must expose the action that will occur");

elements.get("soundBtn").onclick();
assert.equal(window.localStorage.getItem("chappyRiderMuted"), "false",
  "sound preference changes must persist");
assert.equal(elements.get("soundBtn").textContent, "🔊",
  "sound control must reflect its updated preference");
elements.get("vibeBtn").onclick();
assert.equal(window.localStorage.getItem("chappyRiderVibration"), "true",
  "vibration preference changes must persist");
assert.equal(elements.get("vibeBtn").textContent, "📳",
  "vibration control must reflect its updated preference");

elements.get("startBtn").onclick();
assert.equal(frames.size, 1, "starting a game must schedule exactly one animation frame");

for (let i = 0; i < 20; i++) {
  const [id, callback] = frames.entries().next().value;
  frames.delete(id);
  callback(1016 + i * 16);
  assert.ok(frames.size <= 1, "game loop must not schedule duplicate frames");
}

elements.get("pauseBtn").onclick();
assert.equal(frames.size, 0, "pausing must cancel the scheduled animation frame");
elements.get("resumeBtn").onclick();
assert.equal(frames.size, 1, "resuming must schedule one animation frame");
elements.get("retryBtn").onclick();
assert.equal(frames.size, 1, "retry must replace, not duplicate, the animation frame");
elements.get("pauseBtn").onclick();
elements.get("pauseTitleBtn").onclick();
assert.equal(frames.size, 0, "returning to title must leave no animation frame running");
assert.equal(elements.get("pauseScreen").classList.contains("hidden"), true,
  "returning to title must hide the pause overlay");
assert.equal(elements.get("titleScreen").classList.contains("hidden"), false,
  "returning to title must show the title screen");

console.log("Browser startup and interaction smoke checks passed.");

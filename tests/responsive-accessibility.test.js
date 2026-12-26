"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");

const html = fs.readFileSync("index.html", "utf8");
const css = fs.readFileSync("style.css", "utf8");
const game = fs.readFileSync("js/main.js", "utf8");
const serviceWorker = fs.readFileSync("service-worker.js", "utf8");

const viewport = html.match(/<meta name="viewport" content="([^"]+)"/);
assert.ok(viewport, "viewport meta tag must exist");
assert.ok(viewport[1].includes("width=device-width"), "viewport must use device width");
assert.ok(viewport[1].includes("initial-scale=1"), "viewport must define initial scale");
assert.ok(!/user-scalable=no|maximum-scale=1/.test(viewport[1]),
  "users must be able to zoom the page");

assert.ok(/<canvas[^>]*width="360"[^>]*height="640"/.test(html),
  "game canvas must preserve its 360:640 design ratio");
assert.ok(html.includes('tabindex="0"'), "game canvas must be keyboard focusable");
assert.ok(html.includes('aria-label="ゲーム画面'), "game canvas needs an accessible name");

assert.ok(css.includes("aspect-ratio:360/640"), "game shell must preserve its aspect ratio");
assert.ok(css.includes("canvas{display:block;width:100%;height:100%"),
  "canvas must scale to its responsive shell");
assert.ok(css.includes("touch-action:manipulation"),
  "touch controls must avoid unnecessary double-tap delay");
assert.ok(css.includes("button:focus-visible"), "keyboard focus indicator must exist");
assert.ok(css.includes("prefers-reduced-motion:reduce"),
  "motion-sensitive users must have reduced-motion support");
assert.ok(css.includes("width:40px;height:40px"),
  "touch controls must have a 40px target");
assert.ok(css.includes("min-width:40px;min-height:40px"),
  "touch target minimum dimensions must be enforced");

assert.ok(game.includes("pointerdown"), "touch/pointer jump input must exist");
assert.ok(game.includes("keydown"), "keyboard input must exist");
assert.ok(game.includes("visibilitychange"), "tab visibility pause handling must exist");
assert.ok(serviceWorker.includes('const CACHE="chappy-rider-v2.6.7"'),
  "service worker cache version must match v2.6.6");

console.log("Responsive and accessibility source checks passed.");

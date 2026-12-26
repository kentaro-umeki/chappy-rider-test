"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");

const html = fs.readFileSync("index.html", "utf8");
const css = fs.readFileSync("style.css", "utf8");
const game = fs.readFileSync("js/main.js", "utf8");
const serviceWorker = fs.readFileSync("service-worker.js", "utf8");

const viewport = html.match(/<meta name="viewport" content="([^"]+)"/);
assert.ok(viewport, "viewport meta tag must exist");
assert.match(viewport[1], /width=device-width/);
assert.match(viewport[1], /initial-scale=1/);
assert.doesNotMatch(viewport[1], /user-scalable=no|maximum-scale=1/,
  "users must be able to zoom the page");

assert.match(html, /<canvas[^>]*width="360"[^>]*height="640"/,
  "game canvas must preserve its 360:640 design ratio");
assert.match(html, /tabindex="0"/, "game canvas must be keyboard focusable");
assert.match(html, /aria-label="ゲーム画面/, "game canvas needs an accessible name");

assert.match(css, /aspect-ratio:360\/640/, "game shell must preserve its aspect ratio");
assert.match(css, /canvas\{[^}]*width:100%;height:100%/,
  "canvas must scale to its responsive shell");
assert.match(css, /touch-action:manipulation/,
  "touch controls must avoid unnecessary double-tap delay");
assert.match(css, /button:focus-visible/, "keyboard focus indicator must exist");
assert.match(css, /prefers-reduced-motion:reduce/,
  "motion-sensitive users must have reduced-motion support");
assert.match(css, /width:40px;height:40px/,
  "touch controls must have a 40px target");
assert.match(css, /min-width:40px;min-height:40px/,
  "touch target minimum dimensions must be enforced");

assert.match(game, /pointerdown/, "touch/pointer jump input must exist");
assert.match(game, /keydown/, "keyboard input must exist");
assert.match(game, /visibilitychange/, "tab visibility pause handling must exist");
assert.match(serviceWorker, /chappy-rider-v2\.6\.4/,
  "service worker cache version must match the app release");

console.log("Responsive and accessibility source checks passed.");

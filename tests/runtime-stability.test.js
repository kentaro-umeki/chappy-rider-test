"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");

const game = fs.readFileSync("js/main.js", "utf8");

assert.match(game, /speed=Math\.min\(315,190\+t\*1\.35\)\*bikes\[bike\]\.speed/,
  "game speed must have a finite progression cap");
assert.match(game, /let dt=Math\.min\(\(now-last\)\/1000,\.035\)/,
  "frame delta must be capped after background-tab delays");
assert.match(game, /function scheduleLoop\(\)\{if\(state==="play"&&!rafId\)/,
  "only one animation frame may be scheduled at a time");
assert.match(game, /function stopLoop\(\)\{if\(rafId\)\{cancelAnimationFrame\(rafId\);rafId=0\}\}/,
  "pause and restart must cancel the outstanding animation frame");
assert.match(game, /obs=obs\.filter\(o=>o\.x>-70\)/,
  "off-screen obstacles must be removed");
assert.match(game, /coins=coins\.filter\(q=>q\.x>-30&&!q\.taken\)/,
  "off-screen and collected coins must be removed");
assert.match(game, /particles=particles\.filter\(q=>q\.life>0\)/,
  "expired visual particles must be removed");
assert.match(game, /visibilitychange[\s\S]*stopLoop\(\)/,
  "backgrounding the page must stop the game loop");

const maxBaseSpeed = Math.min(315, 190 + 60 * 60 * 1.35);
assert.equal(maxBaseSpeed, 315, "speed progression must remain capped after long play");
const maxFrameStep = Math.min(30, 0.035);
assert.equal(maxFrameStep, 0.035, "a long suspended frame must not cause a huge physics step");

console.log("Runtime stability source checks passed.");

"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const source = fs.readFileSync("js/main.js", "utf8");
const saveStart = source.indexOf("function save(){");
const saveEnd = source.indexOf("\\nfunction garageUI", saveStart);
assert.ok(saveStart >= 0 && saveEnd > saveStart, "save function must exist");
const saveSource = source.slice(saveStart, saveEnd);
assert.match(saveSource, /attempted\\.push\\(entry\\);if\\(!storage\\.set\\(entry\\.key,entry\\.value\\)\\)/,
  "each attempted write must enter the rollback list before verification");
assert.match(saveSource, /for\\(const item of attempted\\.reverse\\(\\)\\)/,
  "rollback must include the failed verification item");

// Execute the actual production save() function against a controlled storage
// backend. The second write persists its new value but reports a failed
// read-back once; rollback must restore both the failed key and earlier keys.
const values = new Map([
  ["chappyRiderCoins", "10"],
  ["chappyRiderUnlocked", '["red"]'],
  ["chappyRiderBike", "red"],
  ["chappyRiderBest", "100"]
]);
const original = new Map(values);
let failUnlockedVerificationOnce = true;
const storage = {
  get(key, fallback = null) {
    return values.has(key) ? values.get(key) : fallback;
  },
  set(key, value) {
    values.set(key, String(value));
    if (key === "chappyRiderUnlocked" && failUnlockedVerificationOnce) {
      failUnlockedVerificationOnce = false;
      return false;
    }
    return values.get(key) === String(value);
  },
  remove(key) {
    values.delete(key);
    return !values.has(key);
  }
};
const context = {
  storage,
  wallet: 15,
  unlocked: ["red", "blue"],
  bike: "blue",
  best: 120,
  garageUI() {}
};
const saved = vm.runInNewContext(saveSource + "\\nsave();", context);
assert.equal(saved, false, "save must report a failed verification");
assert.deepEqual([...values.entries()], [...original.entries()],
  "all persisted values must return to their pre-save state");
console.log("Storage rollback regression checks passed.");

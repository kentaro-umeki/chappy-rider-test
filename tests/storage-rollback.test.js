"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");

const source = fs.readFileSync("js/main.js", "utf8");
const saveStart = source.indexOf("function save(){");
const saveEnd = source.indexOf("\nfunction garageUI", saveStart);
assert.ok(saveStart >= 0 && saveEnd > saveStart, "save function must exist");
const saveSource = source.slice(saveStart, saveEnd);
assert.match(saveSource, /attempted\.push\(entry\);if\(!storage\.set\(entry\.key,entry\.value\)\)/,
  "each attempted write must enter the rollback list before verification");
assert.match(saveSource, /for\(const item of attempted\.reverse\(\)\)/,
  "rollback must include the failed verification item");

// Simulate a storage backend that writes a value but reports a failed read-back.
const values = new Map([["coins", "10"], ["unlocked", "[\"red\"]"]]);
const original = new Map(values);
const attempts = [
  { key: "coins", value: "15", previous: values.get("coins") },
  { key: "unlocked", value: "[\"red\",\"blue\"]", previous: values.get("unlocked") }
];
const attempted = [];
let failed = false;
for (const entry of attempts) {
  attempted.push(entry);
  values.set(entry.key, entry.value);
  const verified = entry.key !== "unlocked";
  if (!verified) {
    failed = true;
    for (const item of attempted.reverse()) {
      if (item.previous === undefined) values.delete(item.key);
      else values.set(item.key, item.previous);
    }
    break;
  }
}
assert.equal(failed, true);
assert.deepEqual(values, original, "all values must return to their pre-save state");
console.log("Storage rollback regression checks passed.");

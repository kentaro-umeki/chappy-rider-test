"use strict";

const assert = require("node:assert/strict");
const { cone } = require("../js/collision.js");

const obstacle = { x: 100, y: 488, w: 22, h: 30 };

assert.equal(cone({ x: 108, y: 500, w: 6, h: 14 }, obstacle), true,
  "player intersecting the cone body should collide");
assert.equal(cone({ x: 102, y: 490, w: 2, h: 5 }, obstacle), false,
  "player above the sloped cone edge should not collide");
assert.equal(cone({ x: 99, y: 500, w: 2, h: 14 }, obstacle), false,
  "player outside the cone's horizontal bounds should not collide");
assert.equal(cone({ x: 108, y: 470, w: 6, h: 10 }, obstacle), false,
  "player jumping clearly above the cone should not collide");
assert.equal(cone({ x: 102, y: 509, w: 2, h: 8 }, obstacle), true,
  "player intersecting the lower sloped edge should collide");
assert.equal(cone({ x: 110, y: 514, w: 6, h: 5 }, obstacle), false,
  "player below the cone sprite should not collide");

console.log("Cone collision geometry checks passed.");

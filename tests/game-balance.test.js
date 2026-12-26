"use strict";

// Simplified geometry regression test for the current Canvas game.
// This checks timing feasibility mathematically; it is not a browser/device play test.
const assert = require("node:assert/strict");

const GRAVITY = 1180;
const JUMP_SPEED = 485;
const PLAYER_X = 76;
const PLAYER_RIGHT = PLAYER_X + 7 + 34;
const BARRIER_WIDTH = 34;
const OBSTACLE_SPAWN_X = 375;
const MAX_BASE_SPEED = 315;
const MIN_SPAWN_INTERVAL = 1.15;
const REQUIRED_CLEARANCE = 32;

const bikes = {
  RED: { speed: 1, jump: 1 },
  BLUE: { speed: 1.04, jump: 0.98 },
  GREEN: { speed: 0.98, jump: 1.05 },
  MTB: { speed: 0.94, jump: 1.12 },
  ROAD: { speed: 1.1, jump: 0.94 }
};

for (const [name, bike] of Object.entries(bikes)) {
  const jumpVelocity = JUMP_SPEED * bike.jump;
  const discriminant = jumpVelocity ** 2 - 2 * GRAVITY * REQUIRED_CLEARANCE;
  assert.ok(discriminant > 0, name + ": jump must clear barrier height");

  const root = Math.sqrt(discriminant);
  const clearStart = (jumpVelocity - root) / GRAVITY;
  const clearEnd = (jumpVelocity + root) / GRAVITY;
  const maxSpeed = MAX_BASE_SPEED * bike.speed;

  // Match the game's horizontal overlap checks for a 34px barrier.
  const overlapStart = (OBSTACLE_SPAWN_X - (PLAYER_RIGHT - 3)) / maxSpeed;
  const overlapEnd = (OBSTACLE_SPAWN_X - (PLAYER_X + 7 - BARRIER_WIDTH + 3)) / maxSpeed;

  // A launch exists only if the jump's vertical-clear interval can cover
  // the complete horizontal-overlap interval.
  const earliestLaunch = overlapEnd - clearEnd;
  const latestLaunch = overlapStart - clearStart;
  assert.ok(
    latestLaunch > earliestLaunch && earliestLaunch >= 0,
    name + ": no feasible launch window for a barrier at maximum speed"
  );

  const totalAirTime = (2 * jumpVelocity) / GRAVITY;
  assert.ok(
    totalAirTime < MIN_SPAWN_INTERVAL,
    name + ": cannot land before the next minimum-interval obstacle"
  );

  console.log(
    name +
      ": launch window " +
      (latestLaunch - earliestLaunch).toFixed(3) +
      "s; airtime " +
      totalAirTime.toFixed(3) +
      "s"
  );
}

console.log("Game-balance regression checks passed for all 5 bikes.");

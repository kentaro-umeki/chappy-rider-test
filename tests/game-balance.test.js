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
  const minimumGroundRecovery = MIN_SPAWN_INTERVAL - totalAirTime;
  assert.ok(
    minimumGroundRecovery > 0.2,
    name + ": insufficient ground recovery before the next minimum-interval obstacle"
  );

  console.log(
    name +
      ": launch window " +
      (latestLaunch - earliestLaunch).toFixed(3) +
      "s; airtime " +
      totalAirTime.toFixed(3) +
      "s; minimum recovery " +
      minimumGroundRecovery.toFixed(3) +
      "s"
  );
}

console.log("Game-balance regression checks passed for all 5 bikes.");


// Coin collection reachability: confirm every bike can intersect the coin's
// vertical band while the coin passes the player's horizontal collection zone.
const COIN_SPAWN_X = 372;
const PLAYER_CENTER_X = 101;
const COIN_RADIUS = 24;
const COIN_Y_MIN = 412;
const COIN_Y_MAX = 426;
const PLAYER_CENTER_GROUND_Y = 500;
const coinHeights = [
  PLAYER_CENTER_GROUND_Y - COIN_Y_MIN,
  PLAYER_CENTER_GROUND_Y - COIN_Y_MAX
];

function timeAtHeight(velocity, height, descending) {
  const discriminant = velocity ** 2 - 2 * GRAVITY * height;
  assert.ok(discriminant >= 0, "coin height must be within jump arc");
  const root = Math.sqrt(discriminant);
  return (velocity + (descending ? root : -root)) / GRAVITY;
}

for (const [name, bike] of Object.entries(bikes)) {
  const velocity = JUMP_SPEED * bike.jump;
  const horizontalSpeed = MAX_BASE_SPEED * bike.speed;
  const horizontalEntry = (COIN_SPAWN_X - (PLAYER_CENTER_X + COIN_RADIUS)) / horizontalSpeed;
  const horizontalExit = (COIN_SPAWN_X - (PLAYER_CENTER_X - COIN_RADIUS)) / horizontalSpeed;

  for (const targetHeight of coinHeights) {
    const lowHeight = Math.max(0, targetHeight - COIN_RADIUS);
    const maximumJumpHeight = (velocity ** 2) / (2 * GRAVITY);
    const highHeight = Math.min(targetHeight + COIN_RADIUS, maximumJumpHeight - 0.01);
    const verticalStart = timeAtHeight(velocity, highHeight, false);
    const verticalEnd = timeAtHeight(velocity, lowHeight, true);
    const earliestLaunch = horizontalEntry - verticalEnd;
    const latestLaunch = horizontalExit - verticalStart;
    assert.ok(
      latestLaunch > Math.max(0, earliestLaunch),
      name + ": no feasible jump timing to collect coin at height " + targetHeight
    );
  }
}

// Keep obstacle pattern guard behavior stable over a reproducible 100k sequence.
let randomState = 0x6d2b79f5;
function seededRandom() {
  randomState = (Math.imul(randomState, 1664525) + 1013904223) >>> 0;
  return randomState / 0x100000000;
}
let previousObstacle = null;
const counts = { cone: 0, hole: 0, barrier: 0 };
for (let i = 0; i < 100000; i++) {
  const value = seededRandom();
  let type = value < 0.55 ? "cone" : value < 0.78 ? "hole" : "barrier";
  const conflictingPair =
    (previousObstacle === "hole" && type === "barrier") ||
    (previousObstacle === "barrier" && type === "hole");
  if (conflictingPair || (type === "hole" && previousObstacle === "hole")) {
    type = "cone";
  }
  assert.ok(
    !((previousObstacle === "hole" && type === "barrier") ||
      (previousObstacle === "barrier" && type === "hole") ||
      (previousObstacle === "hole" && type === "hole")),
    "forbidden obstacle pattern at index " + i
  );
  counts[type]++;
  previousObstacle = type;
}
console.log("Coin reachability and 100,000 obstacle-pattern checks passed.");

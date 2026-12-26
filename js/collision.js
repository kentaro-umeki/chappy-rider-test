"use strict";

(function attachCollision(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    root.ChappyCollision = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function createCollision() {
  function cone(player, obstacle) {
    const left = Math.max(player.x, obstacle.x + 2);
    const right = Math.min(player.x + player.w, obstacle.x + 20);
    if (left >= right) return false;

    // The cone is a triangle: its sloped sides define the actual collision
    // surface, rather than treating the whole sprite rectangle as solid.
    const nearestX = Math.max(left, Math.min(obstacle.x + 11, right));
    const surfaceY =
      obstacle.y + 2 + Math.abs(nearestX - (obstacle.x + 11)) * (24 / 9);

    return player.y < obstacle.y + 26 &&
      player.y + player.h > surfaceY;
  }

  return Object.freeze({ cone });
});

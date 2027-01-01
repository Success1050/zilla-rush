import test from "node:test";
import assert from "node:assert/strict";
import { Game, GROUND, RADIUS } from "../src/engine.js";

const DT = 1 / 120;
function autopilot(seed, target) {
  const g = new Game({ seed });
  g.flap();
  for (let i = 0; i < 120 * 600 && g.state === "playing" && g.score < target; i++) {
    const next = g.pipes.find((p) => p.x > g.player.x - 50);
    const aim = next ? next.gapY + 35 : 365;
    if (g.player.y > aim && g.player.v > 0) g.flap();
    g.step(DT);
  }
  return g;
}

test("every generated course is passable, including at top difficulty", () => {
  for (let seed = 1; seed <= 200; seed++) assert.equal(autopilot(seed, 60).score, 60, `seed ${seed}`);
});
test("the same seed gives the same pipes", () => {
  const a = autopilot(7, 20), b = autopilot(7, 20);
  assert.deepEqual(a.pipes, b.pipes);
});
test("without flapping the player falls and dies on the ground", () => {
  const g = new Game({ seed: 1 });
  g.flap();
  let r = null;
  for (let i = 0; i < 1200 && r !== "dead"; i++) r = g.step(DT);
  assert.equal(r, "dead");
  assert.equal(g.player.y, GROUND - RADIUS);
  assert.equal(g.flap(), false);
});
test("flying into a pipe is fatal", () => {
  const g = new Game({ seed: 1 });
  g.flap();
  g.pipes = [{ x: g.player.x, gapY: 600, gap: 180, passed: false }];
  assert.equal(g.step(DT), "dead");
});
test("revive keeps the score and only works after death", () => {
  const g = autopilot(3, 5);
  assert.equal(g.revive(), false);
  g.state = "dead";
  assert.equal(g.revive(), true);
  assert.equal(g.score, 5);
  assert.equal(g.state, "ready");
});

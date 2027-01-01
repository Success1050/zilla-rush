import test from "node:test";
import assert from "node:assert/strict";
import core from "../dist/index.js";
import { pilot } from "./pilot.mjs";
const { Game, replay, GROUND, RADIUS } = core;

test("300 generated courses are all passable to top difficulty", () => {
  for (let seed = 1; seed <= 300; seed++) assert.ok(pilot(seed, 60).game.score >= 60, `seed ${seed}`);
});
test("a replay reproduces score, coins and length exactly", () => {
  for (let seed = 1; seed <= 50; seed++) {
    const { game, flaps } = pilot(seed, 25);
    assert.deepEqual(replay(seed, flaps, 0), { ok: true, score: game.score, coins: game.coins, ticks: game.tick, revivesUsed: 0 });
  }
});
test("coins can be collected", () => {
  let coins = 0;
  for (let seed = 1; seed <= 50; seed++) coins += pilot(seed, 25).game.coins;
  assert.ok(coins > 20, `got ${coins}`);
});
test("a revived run replays only when the revive was paid for", () => {
  const first = pilot(9, 4);
  const atDeath = first.game.score;
  first.game.revive();
  const { game, flaps } = pilot(9, 10, first.game, first.flaps);
  assert.ok(game.score > atDeath);
  assert.equal(replay(9, flaps, 0).ok, false);
  const paid = replay(9, flaps, 1);
  assert.equal(paid.ok && paid.score, game.score);
});
test("impossible inputs are rejected", () => {
  for (const bad of [[], [5], [0, 50, 20], [0, 1.5], [0, NaN], [0, 1e9]]) assert.equal(replay(1, bad, 0).ok, false, String(bad));
});
test("falling without flapping ends on the ground", () => {
  const g = new Game(1);
  g.flap();
  while (g.state === "playing") g.step();
  assert.equal(g.y, GROUND - RADIUS);
  assert.equal(g.flap(), false);
});

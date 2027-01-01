import { Game, TICKS_PER_SECOND } from "./engine";

export const MAX_TICKS = TICKS_PER_SECOND * 60 * 30; // 30 minutes of play
export const MAX_FLAPS = 20000;

export type ReplayResult =
  | { ok: true; score: number; coins: number; ticks: number; revivesUsed: number }
  | { ok: false; reason: string };

/**
 * Plays a run again from its seed and the tick of every flap.
 * A flap recorded after a death is only valid if a revive was paid for.
 */
export function replay(seed: number, flaps: readonly number[], revives: number): ReplayResult {
  if (flaps.length === 0) return { ok: false, reason: "no flaps" };
  if (flaps.length > MAX_FLAPS) return { ok: false, reason: "too many flaps" };
  const game = new Game(seed);
  let revivesUsed = 0;
  for (const at of flaps) {
    if (!Number.isInteger(at) || at < game.tick || at > MAX_TICKS) return { ok: false, reason: "bad flap time" };
    while (game.tick < at && game.state === "playing") game.step();
    if (game.state === "dead") {
      if (revivesUsed >= revives) return { ok: false, reason: "flap after death" };
      revivesUsed += 1;
      game.revive();
    }
    if (game.tick !== at) return { ok: false, reason: "bad flap time" };
    game.flap();
  }
  while (game.state === "playing" && game.tick < MAX_TICKS) game.step();
  if (game.state !== "dead") return { ok: false, reason: "run too long" };
  return { ok: true, score: game.score, coins: game.coins, ticks: game.tick, revivesUsed };
}

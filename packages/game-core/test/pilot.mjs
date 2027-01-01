import core from "../dist/index.js";
/** Plays automatically until `target` points, then stops flapping and dies. */
export function pilot(seed, target, game = new core.Game(seed), flaps = []) {
  const flap = () => { flaps.push(game.tick); game.flap(); };
  flap();
  while (game.state === "playing" && game.tick < core.MAX_TICKS) {
    const next = game.pipes.find((p) => p.x > core.PLAYER_X - 50);
    const aim = next ? next.gapY + 35 : 365;
    if (game.score < target && game.y > aim && game.v > 0) flap();
    game.step();
  }
  return { game, flaps };
}

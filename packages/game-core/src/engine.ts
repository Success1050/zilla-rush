/**
 * The rules of Zilla Rush. The phone plays with them and the server replays
 * them to check scores, so they must stay deterministic: no Math.random, no
 * clock, no screen size, and only + - * / comparisons and Math.imul.
 */
export const WORLD_H = 780;
export const GROUND = 710;
export const PLAYER_X = 110;
export const RADIUS = 15;
export const PIPE_W = 64;
export const CAP_W = 74;
export const COIN_R = 12;
export const TICKS_PER_SECOND = 120;
export const MAX_REVIVES = 3;
export const REVIVE_COST = 50;

const DT = 1 / TICKS_PER_SECOND;
const SPAWN_X = 600; // beyond the right edge of the widest view
const SPACING = 250;
const START_Y = 340;
const GRAVITY = 1500;
const FLAP = -430;
const MAX_FALL = 620;
const MIN_GAP_Y = 170;
const MAX_GAP_Y = 560;

export type GameState = "ready" | "playing" | "dead";
export type GameEvent = "score" | "coin" | "dead";
export interface Pipe { x: number; gapY: number; gap: number; passed: boolean }
export interface Coin { x: number; y: number }

export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Difficulty rises for the first 40 points, then holds.
const level = (score: number) => Math.min(score, 40);
export const speedFor = (score: number) => 160 + level(score) * 1.5;
export const gapFor = (score: number) => 200 - level(score);
/** Largest height change between two gaps; shrinks with speed so each stays reachable. */
export const stepFor = (score: number) => 190 - level(score);

export class Game {
  state: GameState = "ready";
  score = 0;
  coins = 0;
  tick = 0; // only counts while playing
  distance = 0;
  y = START_Y;
  v = 0;
  pipes: Pipe[] = [];
  coinItems: Coin[] = [];
  private lastGapY = 365;
  private readonly random: () => number;

  constructor(readonly seed: number) {
    this.random = seededRandom(seed);
  }

  flap(): boolean {
    if (this.state === "dead") return false;
    this.state = "playing";
    this.v = FLAP;
    return true;
  }

  /** Keeps score and coins, clears the course and waits for the next tap. */
  revive(): boolean {
    if (this.state !== "dead") return false;
    this.pipes = [];
    this.coinItems = [];
    this.lastGapY = 365;
    this.y = START_Y;
    this.v = 0;
    this.state = "ready";
    return true;
  }

  step(): GameEvent[] {
    if (this.state !== "playing") return [];
    const events: GameEvent[] = [];
    const dx = speedFor(this.score) * DT;
    this.tick += 1;
    this.distance += dx;
    this.v = Math.min(MAX_FALL, this.v + GRAVITY * DT);
    this.y = Math.max(RADIUS, this.y + this.v * DT);

    for (const pipe of this.pipes) pipe.x -= dx;
    for (const coin of this.coinItems) coin.x -= dx;
    this.pipes = this.pipes.filter((p) => p.x > -CAP_W);

    const last = this.pipes[this.pipes.length - 1];
    if (!last) this.spawn(SPAWN_X - 90); // just out of view, so the first pipe arrives sooner
    else if (last.x <= SPAWN_X - SPACING) this.spawn(last.x + SPACING);

    if (this.y + RADIUS >= GROUND || this.pipes.some((p) => this.hits(p))) {
      this.y = Math.min(this.y, GROUND - RADIUS);
      this.state = "dead";
      return ["dead"];
    }
    for (const pipe of this.pipes) {
      if (!pipe.passed && pipe.x < PLAYER_X) {
        pipe.passed = true;
        this.score += 1;
        events.push("score");
      }
    }
    this.coinItems = this.coinItems.filter((coin) => {
      const cx = coin.x - PLAYER_X;
      const cy = coin.y - this.y;
      const reach = RADIUS + COIN_R + 4; // slightly generous
      if (cx * cx + cy * cy < reach * reach) {
        this.coins += 1;
        events.push("coin");
        return false;
      }
      return coin.x > -40;
    });
    return events;
  }

  private spawn(x: number): void {
    const step = stepFor(this.score);
    const lo = Math.max(MIN_GAP_Y, this.lastGapY - step);
    const hi = Math.min(MAX_GAP_Y, this.lastGapY + step);
    const gapY = lo + this.random() * (hi - lo);
    this.lastGapY = gapY;
    this.pipes.push({ x, gapY, gap: gapFor(this.score), passed: false });
    // About one gap in three holds a coin, off-centre so it takes some nerve.
    const roll = this.random();
    const side = this.random() < 0.5 ? -1 : 1;
    if (roll < 0.35) this.coinItems.push({ x, y: gapY + side * 32 });
  }

  private hits(pipe: Pipe): boolean {
    const top = pipe.gapY - pipe.gap / 2;
    const bottom = pipe.gapY + pipe.gap / 2;
    const nearestX = Math.max(pipe.x - PIPE_W / 2, Math.min(PLAYER_X, pipe.x + PIPE_W / 2));
    const dx = PLAYER_X - nearestX;
    const dy = this.y <= top || this.y >= bottom ? 0 : Math.min(this.y - top, bottom - this.y);
    return dx * dx + dy * dy < RADIUS * RADIUS;
  }
}

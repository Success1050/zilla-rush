// Pure game rules: no DOM, no drawing. Units are logical pixels; height is fixed.
export const H = 780;
export const GROUND = 710;
export const PIPE_W = 64;
export const CAP_W = 74;
export const RADIUS = 15;
const GRAVITY = 1500;
const FLAP = -430;
const MAX_FALL = 620;
const SPACING = 250;
const MIN_Y = 170;
const MAX_Y = 560;

// Seeded so that two online players can later be given identical pipes.
export function seededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const speedFor = (score) => 160 + Math.min(score, 40) * 1.5;
export const gapFor = (score) => 200 - Math.min(score, 40);

// Largest height change between two gaps. Shrinks with speed so each stays reachable.
export const stepFor = (score) => 190 - Math.min(score, 40);

export class Game {
  constructor({ width = 360, seed = Date.now() } = {}) {
    this.width = width;
    this.reset(seed);
  }

  reset(seed = Date.now()) {
    this.random = seededRandom(seed);
    this.state = "ready"; // ready -> playing -> dead
    this.score = 0;
    this.distance = 0;
    this.pipes = [];
    this.lastGapY = 365;
    this.player = { x: this.width * 0.3, y: 340, v: 0 };
  }

  flap() {
    if (this.state === "dead") return false;
    this.state = "playing";
    this.player.v = FLAP;
    return true;
  }

  // Keep the score, clear the pipes in view and wait for the next tap.
  revive() {
    if (this.state !== "dead") return false;
    this.pipes = [];
    this.lastGapY = 365;
    this.player.y = 340;
    this.player.v = 0;
    this.state = "ready";
    return true;
  }

  addPipe(x) {
    const maxStep = stepFor(this.score);
    const lo = Math.max(MIN_Y, this.lastGapY - maxStep);
    const hi = Math.min(MAX_Y, this.lastGapY + maxStep);
    const gapY = lo + this.random() * (hi - lo);
    this.lastGapY = gapY;
    this.pipes.push({ x, gapY, gap: gapFor(this.score), passed: false });
  }

  // Returns "score", "dead" or null.
  step(dt) {
    if (this.state !== "playing") return null;
    const p = this.player;
    const dx = speedFor(this.score) * dt;
    this.distance += dx;
    p.v = Math.min(MAX_FALL, p.v + GRAVITY * dt);
    p.y = Math.max(RADIUS, p.y + p.v * dt);

    for (const pipe of this.pipes) pipe.x -= dx;
    this.pipes = this.pipes.filter((pipe) => pipe.x > -CAP_W);
    const last = this.pipes[this.pipes.length - 1];
    if (!last) this.addPipe(this.width + CAP_W);
    else if (last.x <= this.width + CAP_W - SPACING) this.addPipe(last.x + SPACING);

    if (p.y + RADIUS >= GROUND || this.pipes.some((pipe) => this.hits(pipe))) {
      p.y = Math.min(p.y, GROUND - RADIUS);
      this.state = "dead";
      return "dead";
    }
    let scored = null;
    for (const pipe of this.pipes) {
      if (!pipe.passed && pipe.x < p.x) {
        pipe.passed = true;
        this.score += 1;
        scored = "score";
      }
    }
    return scored;
  }

  hits(pipe) {
    const p = this.player;
    const nx = Math.max(pipe.x - PIPE_W / 2, Math.min(p.x, pipe.x + PIPE_W / 2));
    const top = pipe.gapY - pipe.gap / 2;
    const bottom = pipe.gapY + pipe.gap / 2;
    const dx = p.x - nx;
    const dy = p.y <= top || p.y >= bottom ? 0 : Math.min(p.y - top, bottom - p.y);
    return dx * dx + dy * dy < RADIUS * RADIUS;
  }
}

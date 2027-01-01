import { CAP_W, GROUND, PIPE_W, WORLD_H, type Pipe } from "@zilla/game-core";
import type { SkinArt } from "./skins";

type Ctx = CanvasRenderingContext2D;
type Rgb = [number, number, number];
const TAU = Math.PI * 2;
const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
const css = ([r, g, b]: Rgb, a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;

export function disc(c: Ctx, x: number, y: number, r: number) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
function oval(c: Ctx, x: number, y: number, rx: number, ry: number) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); }
function poly(c: Ctx, pts: [number, number][]) { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); }
function repeat(width: number, offset: number, period: number, draw: (x: number, i: number) => void) {
  for (let i = Math.floor(offset / period) - 1; i * period - offset < width + period; i++) draw(i * period - offset, i);
}
const pick = (i: number, n: number) => ((i % n) + n) % n;

// The time of day changes every 10 points.
const KEYS = ["skyTop", "skyLow", "far", "near", "hillA", "hillB", "cloud", "glow"] as const;
type Theme = Record<(typeof KEYS)[number], Rgb> & { night: number };
const theme = (night: number, ...hex: string[]): Theme => ({ night, ...Object.fromEntries(KEYS.map((k, i) => [k, rgb(hex[i]!)])) }) as Theme;
const THEMES = [
  theme(0, "#58c4ee", "#e4f8ff", "#b5e0f1", "#8fcbe3", "#58b368", "#2f8a4e", "#ffffff", "#fff3b0"), // day
  theme(0.15, "#ff8a5c", "#ffe0a3", "#f4b08c", "#d98379", "#a5804d", "#70563d", "#ffe9d6", "#ffd166"), // sunset
  theme(1, "#121a45", "#3f4f93", "#33407d", "#242e62", "#245a5c", "#173f48", "#5d6bab", "#f3f1d8"), // night
  theme(0.1, "#8d8fe0", "#ffd6dc", "#c3b5e3", "#a293cf", "#5fae8b", "#37806c", "#fff4f8", "#ffdfc2"), // dawn
];

export class World {
  private now: Theme = structuredClone(THEMES[0]!);

  /** Blends smoothly towards the theme for this score. */
  update(score: number, dt: number) {
    const to = THEMES[Math.floor(score / 10) % THEMES.length]!;
    const k = 1 - Math.exp(-dt * 1.4);
    for (const key of KEYS) for (let i = 0; i < 3; i++) this.now[key][i]! += (to[key][i]! - this.now[key][i]!) * k;
    this.now.night += (to.night - this.now.night) * k;
  }

  drawBack(c: Ctx, width: number, scroll: number) {
    const t = this.now;
    const sky = c.createLinearGradient(0, 0, 0, 640);
    sky.addColorStop(0, css(t.skyTop)); sky.addColorStop(1, css(t.skyLow));
    c.fillStyle = sky; c.fillRect(0, 0, width, WORLD_H);

    if (t.night > 0.2) {
      c.fillStyle = `rgba(255,255,255,${t.night * 0.8})`;
      repeat(width, scroll * 0.03, 47, (x, i) => disc(c, x + pick(i * 13, 31), 30 + pick(i * 97, 340), 1 + pick(i, 3) * 0.5));
    }
    const gx = width * 0.78;
    const glow = c.createRadialGradient(gx, 150, 10, gx, 150, 120);
    glow.addColorStop(0, css(t.glow, 0.75)); glow.addColorStop(1, css(t.glow, 0));
    c.fillStyle = glow; c.fillRect(gx - 120, 30, 240, 240);
    c.fillStyle = css(t.glow); disc(c, gx, 150, 30);

    c.fillStyle = css(t.cloud, 0.85);
    repeat(width, scroll * 0.1, 210, (x, i) => {
      const y = 80 + pick(i, 4) * 62;
      disc(c, x, y, 15); disc(c, x + 20, y - 9, 21); disc(c, x + 43, y, 16); c.fillRect(x, y, 43, 15);
    });
    this.city(c, width, scroll * 0.18, t.far, 70, [210, 300, 170, 350, 250], 0.1);
    this.city(c, width, scroll * 0.3, t.near, 92, [150, 95, 205, 125], 0.3);
    for (const [color, y, rate, r] of [[t.hillA, 662, 0.45, 32], [t.hillB, 698, 0.65, 27]] as const) {
      c.fillStyle = css(color); c.fillRect(0, y, width, WORLD_H - y);
      repeat(width, scroll * rate, 42, (x, i) => disc(c, x, y, r + pick(i * 7, 3) * 4));
    }
  }

  private city(c: Ctx, width: number, scroll: number, color: Rgb, period: number, heights: number[], dim: number) {
    repeat(width, scroll, period, (x, i) => {
      const k = pick(i, heights.length), h = heights[k]!, w = period * 0.74, y = 660 - h;
      c.fillStyle = css(color); c.fillRect(x, y, w, h);
      if (k % 2) c.fillRect(x + w / 2 - 3, y - 26, 6, 26); else poly(c, [[x, y], [x + w / 2, y - 20], [x + w, y]]), c.fill();
      c.fillStyle = `rgba(255,232,150,${dim + this.now.night * 0.5})`;
      for (let wy = y + 18; wy < 620; wy += 26) for (let n = 0; n < 3; n++) if (pick(i * 5 + n * 3 + wy, 4) > 1) c.fillRect(x + 9 + n * (w / 3.3), wy, 7, 10);
    });
  }

  drawGround(c: Ctx, width: number, scroll: number) {
    const earth = c.createLinearGradient(0, GROUND, 0, WORLD_H);
    earth.addColorStop(0, "#a8744a"); earth.addColorStop(1, "#6f4629");
    c.fillStyle = earth; c.fillRect(0, GROUND, width, WORLD_H - GROUND);
    c.fillStyle = "#00000022";
    repeat(width, scroll, 96, (x) => { disc(c, x + 20, GROUND + 38, 8); disc(c, x + 66, GROUND + 53, 5); });
    c.fillStyle = "#93d548"; c.fillRect(0, GROUND, width, 15);
    c.fillStyle = "#6fb12f";
    repeat(width, scroll, 24, (x) => { poly(c, [[x, GROUND], [x + 12, GROUND], [x + 5, GROUND + 15], [x - 7, GROUND + 15]]); c.fill(); });
    c.fillStyle = "#2f5b16"; c.fillRect(0, GROUND - 2, width, 3);
  }
}

export function drawPipe(c: Ctx, pipe: Pipe) {
  const top = pipe.gapY - pipe.gap / 2, bottom = pipe.gapY + pipe.gap / 2;
  c.save(); c.translate(pipe.x, 0);
  const g = c.createLinearGradient(-CAP_W / 2, 0, CAP_W / 2, 0);
  g.addColorStop(0, "#3f8b1f"); g.addColorStop(0.22, "#a9e85c"); g.addColorStop(0.34, "#d5fb96"); g.addColorStop(0.5, "#74c62f"); g.addColorStop(1, "#2f6c12");
  c.fillStyle = g; c.strokeStyle = "#23490d"; c.lineWidth = 2.5;
  const box = (x: number, y: number, w: number, h: number, r: number) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); c.stroke(); };
  box(-PIPE_W / 2, -10, PIPE_W, top, 0);
  box(-PIPE_W / 2, bottom + 8, PIPE_W, GROUND - bottom - 8, 0);
  c.fillStyle = "#00000026";
  c.fillRect(-PIPE_W / 2, top - 24, PIPE_W, -7); c.fillRect(-PIPE_W / 2, bottom + 24, PIPE_W, 7);
  c.fillStyle = g;
  box(-CAP_W / 2, top - 24, CAP_W, 24, 6); box(-CAP_W / 2, bottom, CAP_W, 24, 6);
  c.restore();
}

export function drawCoin(c: Ctx, x: number, y: number, time: number) {
  const w = Math.max(0.15, Math.abs(Math.cos(time * 3.2)));
  c.save(); c.translate(x, y + Math.sin(time * 4) * 3); c.scale(w, 1);
  c.fillStyle = "#b9770a"; disc(c, 0, 0, 13);
  c.fillStyle = "#ffc531"; disc(c, 0, 0, 11);
  c.fillStyle = "#ffe793"; disc(c, -3, -3, 5);
  c.restore();
}

export interface Pose { x: number; y: number; angle?: number; wing?: number; scale?: number; stretch?: number; hurt?: boolean }
/** Faces right, about 54 units wide at scale 1. */
export function drawZilla(c: Ctx, s: SkinArt, { x, y, angle = 0, wing = 0, scale = 1, stretch = 0, hurt = false }: Pose) {
  c.save(); c.translate(x, y); c.rotate(angle); c.scale(scale * (1 - stretch), scale * (1 + stretch));
  c.lineWidth = 2.2; c.strokeStyle = "#17212e"; c.lineJoin = "round"; c.lineCap = "round";
  const paint = (color: string) => { c.fillStyle = color; c.fill(); c.stroke(); };
  c.beginPath(); c.moveTo(-9, 0); c.quadraticCurveTo(-24, 3, -31, -8); c.quadraticCurveTo(-29, 12, -9, 13); c.closePath(); paint(s.body);
  for (const [sx, sy, k] of [[-18, -5, 0.8], [-10, -12, 1.1], [0, -16, 0.9]] as const) { poly(c, [[sx - 6, sy + 6], [sx - 5 * k, sy - 10 * k], [sx + 7, sy + 2]]); paint(s.spike); }
  for (const fx of [-6, 6]) { oval(c, fx, 16, 5.5, 3.5); paint(s.shade); }
  oval(c, -1, 2, 18, 15); paint(s.body);
  c.save(); oval(c, -1, 2, 17, 14); c.clip();
  c.fillStyle = s.shade; oval(c, -12, 12, 12, 12); c.fill();
  c.fillStyle = s.belly; oval(c, 5, 13, 13, 10); c.fill();
  c.restore();
  c.beginPath(); c.roundRect(3, -16, 25, 20, 9); paint(s.body);
  c.fillStyle = "#ffffff45"; oval(c, 12, -13, 6, 2); c.fill();
  c.beginPath(); c.moveTo(15, -1); c.quadraticCurveTo(21, 1, 27, -2); c.stroke();
  c.fillStyle = "#fff"; poly(c, [[18, 0], [22, 0], [20, 4]]); c.fill();
  c.fillStyle = "#ff7d8a88"; oval(c, 9, -1, 3, 2); c.fill();
  if (s.extra === "robo") { c.fillStyle = "#0f172a"; c.beginPath(); c.roundRect(9, -14, 17, 8, 3); c.fill(); c.fillStyle = hurt ? "#fb4570" : "#22d3ee"; c.fillRect(15, -12, 8, 3.5); }
  else {
    if (s.extra === "band") { c.fillStyle = s.spike; c.fillRect(4, -14, 23, 8); }
    if (hurt) { c.beginPath(); c.moveTo(13, -12); c.lineTo(19, -6); c.moveTo(19, -12); c.lineTo(13, -6); c.stroke(); }
    else { c.fillStyle = "#fff"; disc(c, 16, -9, 5); c.fillStyle = "#101828"; disc(c, 18, -9, 2.7); c.fillStyle = "#fff"; disc(c, 19, -10.3, 1); }
  }
  if (s.extra === "crown") { poly(c, [[7, -15], [5, -27], [11, -21], [16, -29], [20, -21], [26, -27], [24, -15]]); paint(s.spike); }
  c.save(); c.translate(-4, 1); c.rotate(wing); poly(c, [[5, 3], [-22, -11], [-17, -2], [-23, 4], [-15, 6], [-17, 12], [-4, 9]]); paint(s.spike); c.restore();
  c.restore();
}

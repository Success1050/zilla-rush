import { Game, PLAYER_X, TICKS_PER_SECOND, WORLD_H, type SkinId } from "@zilla/game-core";
import { disc, drawCoin, drawPipe, drawZilla, World } from "./art";
import { SKIN_ART } from "./skins";
import { sound } from "./sound";

interface Bit { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: string }
interface Popup { x: number; y: number; life: number; text: string }
export interface StageEvents { onScore(score: number): void; onCoin(coins: number): void; onState(state: Game["state"]): void }

/** Runs and draws the game on a canvas. React only hears about score, coins and state changes. */
export class Stage {
  game = new Game(1);
  flaps: number[] = [];
  skin: SkinId = "classic";
  /** false while a menu is showing: the world drifts by with no player. */
  active = false;
  private readonly c: CanvasRenderingContext2D;
  private readonly world = new World();
  private readonly calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  private readonly observer: ResizeObserver;
  private bits: Bit[] = [];
  private popups: Popup[] = [];
  private raf = 0;
  private last = 0;
  private spare = 0;
  private drift = 0;
  private time = 0;
  private shake = 0;
  private flash = 0;
  private stretch = 0;
  private wing = 0;
  private scale = 1;
  private width = 360;

  constructor(private readonly canvas: HTMLCanvasElement, private readonly events: StageEvents) {
    this.c = canvas.getContext("2d", { alpha: false })!;
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(canvas);
    this.resize();
    this.raf = requestAnimationFrame(this.frame);
  }
  destroy() { cancelAnimationFrame(this.raf); this.observer.disconnect(); }

  begin(seed: number) {
    this.drift += this.game.distance;
    this.game = new Game(seed);
    this.flaps = []; this.bits = []; this.popups = []; this.spare = 0;
    this.active = true;
    this.events.onState("ready");
  }
  revive() { if (this.game.revive()) { this.bits = []; this.events.onState("ready"); } }
  flap() {
    if (!this.active || this.game.state === "dead") return;
    const starting = this.game.state === "ready";
    this.flaps.push(this.game.tick);
    this.game.flap();
    if (starting) this.events.onState("playing");
    this.stretch = 0.2; this.wing = 1;
    this.burst(PLAYER_X - 14, this.game.y + 10, 4, ["#ffffffcc"], 50);
    sound.flap();
  }

  private resize() {
    const box = this.canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    if (!box.height) return;
    this.canvas.width = Math.round(box.width * dpr); this.canvas.height = Math.round(box.height * dpr);
    this.scale = this.canvas.height / WORLD_H; this.width = this.canvas.width / this.scale;
  }
  private burst(x: number, y: number, count: number, colors: string[], speed: number) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, v = speed * (0.4 + Math.random()), max = 0.35 + Math.random() * 0.45;
      this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: max, max, size: 2 + Math.random() * 4, color: colors[i % colors.length]! });
    }
  }

  private frame = (now: number) => {
    const dt = Math.min((now - this.last) / 1000 || 0, 0.05);
    this.last = now; this.time += dt;
    this.update(dt); this.draw();
    this.raf = requestAnimationFrame(this.frame);
  };

  private update(dt: number) {
    const { game } = this;
    if (this.active && game.state === "playing") {
      for (this.spare += dt * TICKS_PER_SECOND; this.spare >= 1 && game.state === "playing"; this.spare -= 1) {
        for (const event of game.step()) this.react(event);
      }
    } else if (!this.active || game.state === "ready") this.drift += dt * 70;
    this.world.update(this.active ? game.score : 0, dt);
    this.shake = Math.max(0, this.shake - dt * 2.5);
    this.flash = Math.max(0, this.flash - dt * 4);
    this.stretch *= Math.exp(-dt * 10); this.wing *= Math.exp(-dt * 7);
    for (const b of this.bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 320 * dt; b.life -= dt; }
    this.bits = this.bits.filter((b) => b.life > 0);
    for (const p of this.popups) { p.y -= 55 * dt; p.life -= dt; }
    this.popups = this.popups.filter((p) => p.life > 0);
  }
  private react(event: "score" | "coin" | "dead") {
    const { game } = this, art = SKIN_ART[this.skin];
    if (event === "score") { this.events.onScore(game.score); sound.score(); }
    if (event === "coin") {
      this.events.onCoin(game.coins); sound.coin();
      this.burst(PLAYER_X + 12, game.y, 12, ["#ffc531", "#fff1b0"], 130);
      this.popups.push({ x: PLAYER_X + 14, y: game.y - 24, life: 0.8, text: "+1" });
    }
    if (event === "dead") {
      this.burst(PLAYER_X, game.y, 26, [art.body, art.spike, "#ffffff"], 220);
      if (!this.calm) { this.shake = 1; this.flash = 1; }
      sound.crash();
      try { navigator.vibrate?.(80); } catch { /* not supported */ }
      this.events.onState("dead");
    }
  }

  private draw() {
    const { c, game, width } = this, scroll = this.drift + game.distance;
    c.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    this.world.drawBack(c, width, scroll);
    c.save();
    if (this.shake) c.translate(Math.sin(this.time * 90) * 7 * this.shake, Math.cos(this.time * 75) * 5 * this.shake);
    if (this.active) {
      for (const pipe of game.pipes) if (pipe.x < width + 50) drawPipe(c, pipe);
      for (const coin of game.coinItems) if (coin.x < width + 20) drawCoin(c, coin.x, coin.y, this.time);
    }
    this.world.drawGround(c, width, scroll);
    if (this.active) {
      const ready = game.state === "ready", dead = game.state === "dead";
      drawZilla(c, SKIN_ART[this.skin], {
        x: PLAYER_X, y: game.y + (ready ? Math.sin(this.time * 4) * 7 : 0),
        angle: ready ? 0 : Math.max(-0.42, Math.min(1.15, game.v / 560)),
        wing: dead ? 0.3 : Math.sin(this.time * 14) * 0.35 - this.wing * 0.7, stretch: this.stretch, hurt: dead, scale: 1.08,
      });
      for (const b of this.bits) { c.globalAlpha = b.life / b.max; c.fillStyle = b.color; disc(c, b.x, b.y, b.size); }
      c.textAlign = "center"; c.font = '700 20px "Fredoka Variable", sans-serif';
      for (const p of this.popups) { c.globalAlpha = Math.min(1, p.life * 2); c.fillStyle = "#fff6cf"; c.strokeStyle = "#7a4a00"; c.lineWidth = 4; c.strokeText(p.text, p.x, p.y); c.fillText(p.text, p.x, p.y); }
      c.globalAlpha = 1;
    }
    c.restore();
    if (this.flash) { c.fillStyle = `rgba(255,255,255,${this.flash * 0.7})`; c.fillRect(0, 0, width, WORLD_H); }
  }
}

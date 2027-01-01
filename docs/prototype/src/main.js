import { CONFIG } from "./config.js";
import { Game, H } from "./engine.js";
import { SKINS, skinById } from "./skins.js";
import { drawWorld, drawGround, drawPipe, drawZilla } from "./draw.js";

const $ = (id) => document.getElementById(id);
const all = (q) => document.querySelectorAll(q);
const canvas = $("game"), ctx = canvas.getContext("2d");

// --- Saved progress (this device only until accounts exist) ---
const KEY = "zilla-rush";
const save = { best: 0, coins: CONFIG.startingCoins, skin: "classic", sound: true, day: "", points: {} };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY)) || {}); } catch { /* unreadable: start fresh */ }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* storage blocked */ } };
function checkDay() {
  const day = new Date().toISOString().slice(0, 10); // the board resets at midnight UTC
  if (save.day !== day) { save.day = day; save.points = {}; store(); }
}

// --- Sound ---
let audio;
function beep(from, to, time, type = "square") {
  if (!save.sound) return;
  try {
    audio ||= new AudioContext();
    audio.resume();
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
    o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + time);
    g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.001, t + time);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + time);
  } catch { /* no audio available */ }
}

// --- Screens ---
const game = new Game();
let screen = "home", banked = 0, diedAt = 0;
function show(next) {
  screen = next;
  for (const id of ["home", "over", "skins"]) $(id).hidden = id !== next;
  $("score").hidden = next !== "play";
  refresh();
}
function refresh() {
  checkDay();
  all("[data-coins]").forEach((e) => (e.textContent = save.coins));
  all("[data-best]").forEach((e) => (e.textContent = save.best));
  $("sound").textContent = save.sound ? "🔊" : "🔇";
  $("score").textContent = game.score;
  $("revive").textContent = `Revive with ${CONFIG.reviveCost} coins`;
  $("revive").disabled = save.coins < CONFIG.reviveCost;
  $("revive").style.opacity = $("revive").disabled ? 0.5 : 1;
  if (screen === "home") renderBoard();
  if (screen === "skins") renderSkins();
}
function portrait(skin, w, h, scale) {
  const c = document.createElement("canvas");
  c.width = w * 2; c.height = h * 2;
  const g = c.getContext("2d");
  g.scale(2, 2);
  drawZilla(g, skin, { x: w / 2, y: h / 2 + 2, scale });
  return c;
}
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function renderBoard() {
  const teams = SKINS.map((s) => ({ s, n: s.rival + (save.points[s.id] || 0) })).sort((a, b) => b.n - a.n);
  const rows = teams.map(({ s, n }, i) => ({ s, n, i })).filter(({ s, i }) => i < 5 || s.id === save.skin);
  if (rows.length > 5) rows.splice(4, 1); // always keep the player's own team visible
  $("teams").replaceChildren(...rows.map(({ s, n, i }) => {
    const li = el("li", s.id === save.skin ? "you" : ""), mid = el("div"), track = el("div", "track"), bar = el("i");
    mid.append(`${s.name} `); if (s.id === save.skin) mid.append(el("em", "", "YOU"));
    bar.style.width = `${(n / teams[0].n) * 100}%`; track.append(bar); mid.append(track);
    li.append(el("span", "", i ? i + 1 : "👑"), portrait(s, 34, 27, 0.55), mid, el("b", "", n));
    return li;
  }));
  $("today").textContent = `You: +${Object.values(save.points).reduce((a, b) => a + b, 0)} today`;
}
function renderSkins() {
  $("skinList").replaceChildren(...SKINS.map((s) => {
    const on = s.id === save.skin, card = el("div", on ? "skin on" : "skin");
    const b = el("button", on ? "btn green" : "btn gold", on ? "Equipped" : "Equip");
    b.onclick = () => { save.skin = s.id; store(); refresh(); };
    card.append(portrait(s, 90, 72, 1.3), el("b", "", s.name), el("small", "", s.tag), b);
    return card;
  }));
}
let toastTimer;
function toast(text) {
  $("toast").textContent = text; $("toast").classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => $("toast").classList.remove("show"), 2600);
}

// --- Play ---
function start() { game.reset(); banked = 0; show("play"); }
function finish() {
  diedAt = performance.now();
  checkDay();
  const gained = game.score - banked; // after a revive, only count the new points
  banked = game.score;
  save.points[save.skin] = (save.points[save.skin] || 0) + gained;
  save.best = Math.max(save.best, game.score);
  store();
  beep(300, 60, 0.35, "sawtooth");
  $("finalScore").textContent = game.score;
  $("teamPoints").textContent = `⚔️ +${game.score} for ${skinById(save.skin).name}`;
  show("over");
}
function flap() { if (screen === "play" && game.flap()) beep(380, 620, 0.09); }

canvas.addEventListener("pointerdown", (e) => { e.preventDefault(); flap(); });
addEventListener("keydown", (e) => {
  if (screen !== "play" || !["Space", "ArrowUp"].includes(e.code)) return;
  e.preventDefault();
  if (!e.repeat) flap();
});
// Ignore taps left over from frantic flapping at the moment of death.
const settled = (fn) => () => { if (performance.now() - diedAt > 400) fn(); };
$("play").onclick = start;
$("retry").onclick = settled(start);
$("goHome").onclick = settled(() => { game.reset(); show("home"); });
$("revive").onclick = settled(() => {
  if (save.coins < CONFIG.reviveCost || !game.revive()) return;
  save.coins -= CONFIG.reviveCost; store(); show("play");
});
$("openSkins").onclick = () => show("skins");
$("closeSkins").onclick = () => show("home");
$("sound").onclick = () => { save.sound = !save.sound; store(); refresh(); };
all("[data-soon]").forEach((b) => (b.onclick = () => toast(`${b.dataset.soon} comes in a later version`)));
all("[data-web]").forEach((b) => (b.onclick = settled(() => {
  const path = b.dataset.web === "premium" ? CONFIG.premiumPath : CONFIG.rewardsPath;
  if (CONFIG.websiteUrl) window.open(CONFIG.websiteUrl + path, "_blank", "noopener");
  else toast("This will open the website once it is live");
})));

// --- Loop: fixed steps, so the game plays the same on every screen ---
const STEP = 1 / 120;
let last = 0, spare = 0, idle = 0, scale = 1;
function resize() {
  const r = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(r.width * d); canvas.height = Math.round(r.height * d);
  scale = canvas.height / H;
  game.width = canvas.width / scale;
  game.player.x = game.width * 0.3;
}
function frame(now) {
  const dt = Math.min((now - last) / 1000 || 0, 0.05);
  last = now;
  if (screen === "play") {
    for (spare += dt; spare >= STEP && game.state !== "dead"; spare -= STEP) {
      const event = game.step(STEP);
      if (event === "score") { $("score").textContent = game.score; beep(780, 1180, 0.12, "triangle"); }
      if (event === "dead") finish();
    }
  }
  if (game.state === "ready") idle += dt * 60;
  $("hint").hidden = !(screen === "play" && game.state === "ready");
  const scroll = game.distance + idle, p = game.player;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  drawWorld(ctx, game.width, scroll);
  game.pipes.forEach((pipe) => drawPipe(ctx, pipe));
  drawGround(ctx, game.width, scroll);
  if (screen === "play" || screen === "over") {
    const ready = game.state === "ready";
    drawZilla(ctx, skinById(save.skin), {
      x: p.x, y: p.y + (ready ? Math.sin(now / 250) * 6 : 0),
      angle: Math.max(-0.4, Math.min(1.1, p.v / 600)),
      wing: game.state === "dead" ? 0 : Math.sin(now / 55) * 0.55,
    });
  }
  requestAnimationFrame(frame);
}
function tick() {
  const s = Math.floor((Date.UTC(1970, 0, 1 + Math.floor(Date.now() / 864e5) + 1) - Date.now()) / 1000);
  $("reset").textContent = "Resets in " + [s / 3600, (s / 60) % 60, s % 60].map((n) => String(Math.floor(n)).padStart(2, "0")).join(":");
  if (save.day !== new Date().toISOString().slice(0, 10)) refresh();
}
addEventListener("resize", resize);
resize(); show("home"); tick(); setInterval(tick, 1000); requestAnimationFrame(frame);
if (["localhost", "127.0.0.1"].includes(location.hostname)) window.zillaDebug = { game, flap }; // local testing only

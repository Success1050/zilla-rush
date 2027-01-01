import { H, GROUND, PIPE_W, CAP_W } from "./engine.js";

const circle = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); };
const ellipse = (c, x, y, rx, ry, a = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, Math.PI * 2); };
function shape(c, pts) { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); }

// Repeats a layer of the given period across the screen.
function repeat(width, offset, period, fn) {
  for (let i = Math.floor(offset / period) - 1; i * period - offset < width + period; i++) fn(i * period - offset, i);
}

export function drawWorld(c, width, scroll) {
  const sky = c.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#bfe6f2"); sky.addColorStop(1, "#eef8fa");
  c.fillStyle = sky; c.fillRect(0, 0, width, H);

  c.fillStyle = "#ffffffd9";
  repeat(width, scroll * 0.12, 190, (x, i) => {
    const y = 70 + (((i % 4) + 4) % 4) * 55;
    circle(c, x, y, 13); circle(c, x + 17, y - 6, 18); circle(c, x + 36, y, 13);
    c.fillRect(x, y, 36, 13);
  });
  // A distant city skyline
  c.fillStyle = "#cfe6ef";
  repeat(width, scroll * 0.2, 64, (x, i) => {
    const k = ((i % 5) + 5) % 5, h = [190, 280, 150, 330, 230][k];
    c.fillRect(x, 640 - h, 46, h + 40);
    c.fillRect(x + 18, 640 - h - 24, 8, 24);
  });
  for (const [color, y, rate, r] of [["#3f8a47", 660, 0.4, 30], ["#2a6336", 694, 0.6, 27]]) {
    c.fillStyle = color;
    c.fillRect(0, y, width, H - y);
    repeat(width, scroll * rate, 38, (x, i) => circle(c, x, y, r + (i % 2 ? 5 : 0)));
  }
}

export function drawGround(c, width, scroll) {
  c.fillStyle = "#93693f"; c.fillRect(0, GROUND, width, H - GROUND);
  c.fillStyle = "#7d5733";
  repeat(width, scroll, 90, (x) => { circle(c, x + 20, GROUND + 40, 8); circle(c, x + 62, GROUND + 55, 5); });
  c.fillStyle = "#8cc63f"; c.fillRect(0, GROUND, width, 13);
  c.fillStyle = "#6fa52d";
  repeat(width, scroll, 22, (x) => { shape(c, [[x, GROUND], [x + 11, GROUND], [x + 5, GROUND + 13], [x - 6, GROUND + 13]]); c.fill(); });
}

export function drawPipe(c, pipe) {
  const top = pipe.gapY - pipe.gap / 2, bottom = pipe.gapY + pipe.gap / 2, x = pipe.x;
  const g = c.createLinearGradient(x - CAP_W / 2, 0, x + CAP_W / 2, 0);
  g.addColorStop(0, "#4f8a1c"); g.addColorStop(0.3, "#c9f08a"); g.addColorStop(0.55, "#7cc02f"); g.addColorStop(1, "#3c6f12");
  c.fillStyle = g; c.strokeStyle = "#2f5710"; c.lineWidth = 2;
  const box = (bx, by, w, h, r = 0) => { c.beginPath(); c.roundRect(bx, by, w, h, r); c.fill(); c.stroke(); };
  box(x - PIPE_W / 2, -10, PIPE_W, top);
  box(x - PIPE_W / 2, bottom + 10, PIPE_W, GROUND - bottom - 10);
  box(x - CAP_W / 2, top - 22, CAP_W, 22, 4);
  box(x - CAP_W / 2, bottom, CAP_W, 22, 4);
}

// Centred on 0,0 and facing right, about 50 units wide.
export function drawZilla(c, skin, { x = 0, y = 0, angle = 0, wing = 0, scale = 1 } = {}) {
  c.save();
  c.translate(x, y); c.rotate(angle); c.scale(scale, scale);
  c.lineWidth = 2; c.strokeStyle = "#1b2533"; c.lineJoin = "round";
  const paint = (color) => { c.fillStyle = color; c.fill(); c.stroke(); };
  shape(c, [[-10, 2], [-30, -6], [-25, 3], [-12, 12]]); paint(skin.body); // tail
  for (const [sx, sy] of [[-17, -5], [-10, -12], [-1, -16]]) { shape(c, [[sx - 5, sy + 5], [sx - 5, sy - 8], [sx + 6, sy + 1]]); paint(skin.spike); }
  ellipse(c, -1, 2, 17, 14); paint(skin.body);
  c.save(); ellipse(c, -1, 2, 16, 13); c.clip(); c.fillStyle = skin.belly; ellipse(c, 4, 13, 13, 9); c.fill(); c.restore();
  ellipse(c, -5, 16, 5, 3); paint(skin.body);
  ellipse(c, 6, 16, 5, 3); paint(skin.body);
  c.beginPath(); c.roundRect(4, -14, 23, 18, 8); paint(skin.body); // head
  c.beginPath(); c.moveTo(15, -1); c.lineTo(26, -1); c.stroke();
  c.fillStyle = "#fff"; shape(c, [[19, -1], [23, -1], [21, 3]]); c.fill();
  if (skin.extra === "robo") { c.fillStyle = "#0f172a"; c.fillRect(10, -12, 14, 6); c.fillStyle = "#22d3ee"; c.fillRect(15, -10, 7, 2.5); }
  else {
    if (skin.extra === "band") { c.fillStyle = skin.spike; c.fillRect(5, -12, 21, 7); }
    c.fillStyle = "#fff"; circle(c, 15, -8, 4); c.fillStyle = "#111827"; circle(c, 16.5, -8, 2);
  }
  if (skin.extra === "crown") { shape(c, [[7, -14], [6, -25], [11, -19], [15, -26], [19, -19], [24, -25], [23, -14]]); paint(skin.spike); }
  c.save(); c.translate(-5, 1); c.rotate(wing); shape(c, [[4, 3], [-20, -9], [-16, 0], [-20, 6], [-10, 7]]); paint(skin.spike); c.restore();
  c.restore();
}

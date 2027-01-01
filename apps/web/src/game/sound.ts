import { useSaved } from "@/lib/store";

let ctx: AudioContext | null = null;
let timer: ReturnType<typeof setInterval> | null = null;
let nextNote = 0;
let beat = 0;

function audio() {
  try { ctx ??= new AudioContext(); if (ctx.state === "suspended") void ctx.resume(); return ctx; } catch { return null; }
}
function note(from: number, to: number, length: number, volume: number, type: OscillatorType, at?: number) {
  const a = audio(); if (!a) return;
  const t = at ?? a.currentTime, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + length);
  g.gain.setValueAtTime(volume, t); g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + length);
}
const sfx = (fn: () => void) => () => { if (useSaved.getState().sound) fn(); };
export const sound = {
  flap: sfx(() => note(340, 640, 0.1, 0.05, "triangle")),
  score: sfx(() => note(784, 1175, 0.14, 0.05, "triangle")),
  coin: sfx(() => { note(988, 988, 0.07, 0.05, "square"); const a = audio(); if (a) note(1319, 1319, 0.2, 0.05, "square", a.currentTime + 0.07); }),
  crash: sfx(() => { note(260, 45, 0.4, 0.12, "sawtooth"); note(120, 35, 0.5, 0.15, "square"); }),
  click: sfx(() => note(520, 700, 0.05, 0.03, "sine")),
  best: sfx(() => { const a = audio(); if (a) [523, 659, 784, 1047].forEach((f, i) => note(f, f, 0.22, 0.06, "triangle", a.currentTime + i * 0.1)); }),
};

// A light original loop: bass note plus arpeggio over four chords.
const CHORDS = [[262, 330, 392], [220, 262, 330], [175, 220, 262], [196, 247, 294]];
const SIXTEENTH = 0.16;
export function startMusic() {
  const a = audio();
  if (!a || timer || !useSaved.getState().music) return;
  nextNote = a.currentTime + 0.1; beat = 0;
  timer = setInterval(() => {
    while (nextNote < a.currentTime + 0.4) {
      const chord = CHORDS[Math.floor(beat / 16) % 4]!, step = beat % 16;
      if (step % 8 === 0) note(chord[0]! / 2, chord[0]! / 2, 0.5, 0.045, "triangle", nextNote);
      if (step % 2 === 0) { const f = chord[[0, 1, 2, 1][(step / 2) % 4]!]! * (step === 14 ? 4 : 2); note(f, f, 0.18, 0.014, "square", nextNote); }
      nextNote += SIXTEENTH; beat++;
    }
  }, 120);
}
export function stopMusic() { if (timer) clearInterval(timer); timer = null; }

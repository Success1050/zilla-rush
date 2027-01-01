"use client";
import { useEffect, useRef } from "react";
import { SKIN_NAMES, type SkinId } from "@zilla/game-core";
import { drawZilla } from "@/game/art";
import { SKIN_ART } from "@/game/skins";

/** A Zilla portrait. `size` is the width in pixels. */
export function Zilla({ skin, size, flying = false, className }: { skin: SkinId; size: number; flying?: boolean; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const height = Math.round(size * 0.84);
  useEffect(() => {
    const canvas = ref.current!, c = canvas.getContext("2d")!, dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = size * dpr; canvas.height = height * dpr;
    const draw = (wing: number) => {
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, size, height);
      drawZilla(c, SKIN_ART[skin], { x: size * 0.52, y: height * 0.58, scale: size / 72, wing });
    };
    if (!flying || matchMedia("(prefers-reduced-motion: reduce)").matches) { draw(0); return; }
    let raf = 0;
    const loop = (t: number) => { draw(Math.sin(t / 90) * 0.45); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [skin, size, height, flying]);
  return <canvas ref={ref} style={{ width: size, height }} className={className} role="img" aria-label={SKIN_NAMES[skin]} />;
}

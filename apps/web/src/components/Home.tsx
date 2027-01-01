"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { Crown, Music, Music2, Play, Shirt, Swords, Trophy, Users, Volume2, VolumeX, WifiOff, Zap } from "lucide-react";
import type { SkinId } from "@zilla/game-core";
import type { Player, Wars } from "@/lib/api";
import { skinName } from "@/game/skins";
import { useSaved } from "@/lib/store";
import { Coin } from "./Coin";
import { Zilla } from "./Zilla";

const rise = (i: number) => ({ initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 }, transition: { delay: i * 0.06, type: "spring" as const, stiffness: 260, damping: 22 } });

interface Props { player?: Player; wars?: Wars; offline: boolean; skin: SkinId; best: number; onPlay(): void; onSkins(): void; onSoon(what: string): void; onRetry(): void }
export function Home({ player, wars, offline, skin, best, onPlay, onSkins, onSoon, onRetry }: Props) {
  const { sound, music } = useSaved();
  return (
    <div className="absolute inset-0 flex flex-col items-center overflow-y-auto px-4 [scrollbar-width:none] pt-[max(14px,env(safe-area-inset-top))] pb-[max(14px,env(safe-area-inset-bottom))]">
      <div className="flex w-full items-center gap-2">
        <button aria-label="Sound effects" aria-pressed={sound} onClick={() => useSaved.setState({ sound: !sound })} className="btn size-11 bg-panel px-0">{sound ? <Volume2 size={20} /> : <VolumeX size={20} />}</button>
        <button aria-label="Music" aria-pressed={music} onClick={() => useSaved.setState({ music: !music })} className={`btn size-11 bg-panel px-0 ${music ? "" : "opacity-60"}`}>{music ? <Music size={20} /> : <Music2 size={20} />}</button>
        <div className="btn ml-auto cursor-default bg-panel tabular-nums"><Coin />{player?.coins ?? "–"}</div>
      </div>

      <div className="my-auto flex w-full max-w-sm flex-col items-center gap-2.5 py-2">
        <motion.div animate={{ y: [0, -9, 0] }} transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}><Zilla skin={skin} size={104} flying /></motion.div>
        <motion.h1 {...rise(0)} className="title-stroke -mt-3 font-display text-6xl font-bold drop-shadow-[0_6px_0_#0004]">Zilla Rush</motion.h1>
        <div className="flex items-center gap-2 rounded-full bg-ink/65 px-4 py-1 font-bold"><Trophy size={16} className="text-gold" /> Best {best}</div>

        <motion.section {...rise(1)} aria-label="Zilla Wars" className="panel w-full p-3 text-sm">
          <header className="mb-2 flex items-center gap-2 px-1"><Swords size={18} className="text-gold" /><h2 className="font-display text-base font-semibold text-gold">Zilla Wars</h2>{wars && <Countdown to={wars.resetsAt} />}</header>
          {wars ? <Board wars={wars} mine={skin} /> : offline
            ? <div className="flex flex-col items-center gap-2 py-5 text-center"><WifiOff /><p>You&apos;re offline. You can still play, but team points won&apos;t count.</p><button className="btn bg-line" onClick={onRetry}>Try again</button></div>
            : <div className="h-44 animate-pulse rounded-2xl bg-white/5" role="status" aria-label="Loading the board" />}
        </motion.section>

        <motion.button {...rise(2)} onClick={onPlay} className="btn min-h-14 w-64 bg-leaf text-2xl"><Play fill="currentColor" /> PLAY</motion.button>
        <motion.div {...rise(3)}><Link href="/premium/" className="btn w-64 bg-gold text-[#3b2a00]"><Crown size={20} /> Premium Subscription</Link></motion.div>
        <motion.div {...rise(4)} className="flex justify-center gap-2">
          <button onClick={onSkins} className="btn px-3 text-sm whitespace-nowrap bg-[#8133b8]"><Shirt size={18} /> Skins</button>
          <button onClick={() => onSoon("Play with Friends")} className="btn px-3 text-sm whitespace-nowrap bg-[#46637a]"><Users size={18} /> Friends</button>
          <button onClick={() => onSoon("Quick Match")} className="btn px-3 text-sm whitespace-nowrap bg-[#1f74b5]"><Zap size={18} /> Quick Match</button>
        </motion.div>
      </div>
    </div>
  );
}

function Board({ wars, mine }: { wars: Wars; mine: SkinId }) {
  const top = Math.max(1, wars.teams[0]?.points ?? 0);
  return (
    <>
      <ol>
        {wars.teams.map(({ skin, points }, i) => (
          <motion.li layout key={skin} className={`grid grid-cols-[18px_36px_1fr_auto] items-center gap-2 rounded-xl px-2 py-0.5 ${skin === mine ? "bg-white/12" : ""}`}>
            {i === 0 && points ? <Crown size={17} className="text-gold" fill="currentColor" /> : <span className="text-center text-white/70">{i + 1}</span>}
            <Zilla skin={skin} size={36} />
            <div><div className="flex items-center gap-1.5 font-bold">{skinName(skin)}{skin === mine && <span className="rounded bg-gold px-1 text-[10px] text-ink">YOU</span>}</div>
              <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-white/15"><motion.div className="h-full rounded-full bg-gold" initial={{ width: 0 }} animate={{ width: `${(points / top) * 100}%` }} /></div></div>
            <b className="tabular-nums">{points}</b>
          </motion.li>
        ))}
      </ol>
      <footer className="mt-2 flex justify-between px-1 text-xs"><span className="text-white/75">{wars.yesterday ? `Yesterday: ${skinName(wars.yesterday)}` : "No winner yesterday"}</span><b className="text-[#b6f06a]">You: +{wars.myPoints} today</b></footer>
    </>
  );
}

function Countdown({ to }: { to: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const s = Math.max(0, Math.floor((Date.parse(to) - now) / 1000));
  return <span className="ml-auto text-xs tabular-nums text-white/75">Resets in {[s / 3600, (s / 60) % 60, s % 60].map((n) => String(Math.floor(n)).padStart(2, "0")).join(":")}</span>;
}

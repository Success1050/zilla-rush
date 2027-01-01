"use client";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Flag, Gift, Heart, House, Medal, RotateCcw, Share2, Swords, Trophy } from "lucide-react";
import { REVIVE_COST, type SkinId } from "@zilla/game-core";
import { skinName } from "@/game/skins";
import { Coin } from "./Coin";
import { Modal } from "./Modal";

const MEDALS = [[40, "Diamond", "#8be9ff"], [30, "Gold", "#ffc531"], [20, "Silver", "#dbe4ec"], [10, "Bronze", "#e39a5c"]] as const;

interface Props {
  score: number; best: number; newBest: boolean; collected: number; coins: number | null; skin: SkinId; ranked: boolean;
  revivesLeft: number; busy: boolean; onRevive(): void; onHome(): void; onRetry(): void; onRewards(): void; onShare(): void;
}
export function GameOver(p: Props) {
  // Ignore taps left over from flapping at the moment of the crash.
  const [settled, setSettled] = useState(false);
  useEffect(() => { const t = setTimeout(() => setSettled(true), 450); return () => clearTimeout(t); }, []);
  const off = !settled || p.busy;
  const medal = MEDALS.find(([min]) => p.score >= min);
  const canRevive = p.ranked && p.revivesLeft > 0 && (p.coins ?? 0) >= REVIVE_COST;
  return (
    <Modal title="Game Over">
      <div className="flex flex-col items-center gap-3 overflow-y-auto pb-1">
        <div className="flex w-full items-center justify-around rounded-2xl bg-ink/60 py-3">
          <div className="text-center"><div className="flex items-center gap-1 text-sm text-white/75"><Flag size={14} /> Score</div><motion.div initial={{ scale: 0.3 }} animate={{ scale: 1 }} transition={{ type: "spring", delay: 0.15, stiffness: 300, damping: 12 }} className="font-display text-5xl font-bold tabular-nums">{p.score}</motion.div></div>
          {medal && <motion.div initial={{ rotate: -120, scale: 0 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: "spring", delay: 0.35 }} className="text-center text-xs font-bold" style={{ color: medal[2] }}><Medal size={46} className="mx-auto" />{medal[1]}</motion.div>}
          <div className="text-center"><div className="flex items-center gap-1 text-sm text-white/75"><Trophy size={14} /> Best</div><div className="font-display text-5xl font-bold tabular-nums text-gold">{p.best}</div></div>
        </div>
        {p.newBest && <p className="font-display text-lg font-semibold text-gold">New best score!</p>}
        <div className="flex flex-wrap justify-center gap-2 text-sm font-bold">
          {p.ranked ? <span className="flex items-center gap-1.5 rounded-full bg-ink/60 px-3 py-1.5"><Swords size={15} /> +{p.score} for {skinName(p.skin)}</span> : <span className="rounded-full bg-ink/60 px-3 py-1.5">Offline game: not ranked</span>}
          <span className="flex items-center gap-1.5 rounded-full bg-ink/60 px-3 py-1.5"><Coin size={15} /> +{p.collected} collected</span>
        </div>
        <button disabled={off} onClick={p.onRewards} className="btn min-h-13 w-full bg-leaf text-lg"><Gift size={21} /> Gift Card Rewards</button>
        {p.ranked && <button disabled={off || !canRevive} onClick={p.onRevive} className="btn w-full bg-[#46637a]"><Heart size={18} /> {p.revivesLeft ? <>Revive for {REVIVE_COST} <Coin size={16} /> ({p.revivesLeft} left)</> : "No revives left"}</button>}
        {p.ranked && p.coins !== null && <p className="text-sm text-white/75">You have {p.coins} coins</p>}
        <div className="flex gap-3">
          {([["Home", House, p.onHome, "bg-[#46637a]"], ["Retry", RotateCcw, p.onRetry, "bg-leaf"], ["Share", Share2, p.onShare, "bg-[#1f74b5]"]] as const).map(([label, Icon, run, color]) => (
            <button key={label} disabled={off} onClick={run} className={`btn w-20 flex-col gap-0.5 px-0 py-2.5 text-xs ${color}`}><Icon size={24} />{label}</button>
          ))}
        </div>
      </div>
    </Modal>
  );
}

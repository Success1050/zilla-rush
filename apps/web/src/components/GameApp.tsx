"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { QueryClient, QueryClientProvider, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import confetti from "canvas-confetti";
import { MAX_REVIVES, type SkinId } from "@zilla/game-core";
import { api, ApiError, type Player } from "@/lib/api";
import { submitPending } from "@/lib/runs";
import { useSaved } from "@/lib/store";
import { sound, startMusic, stopMusic } from "@/game/sound";
import { Stage } from "@/game/stage";
import { Coin } from "./Coin";
import { GameOver } from "./GameOver";
import { Home } from "./Home";
import { Skins } from "./Skins";

type Screen = "home" | "starting" | "ready" | "playing" | "over";
const client = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 15_000 } } });

export function GameApp() {
  // Saved settings live in the browser, so render only once we are there.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return <QueryClientProvider client={client}>{mounted ? <Main /> : <div className="h-dvh bg-[#58c4ee]" />}</QueryClientProvider>;
}

function Main() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<Stage | null>(null);
  const runId = useRef<string | null>(null);
  const router = useRouter();
  const queries = useQueryClient();
  const [screen, setScreen] = useState<Screen>("home");
  const [skinsOpen, setSkinsOpen] = useState(false);
  const [score, setScore] = useState(0);
  const [collected, setCollected] = useState(0);
  const [revivesLeft, setRevivesLeft] = useState(MAX_REVIVES);
  const [newBest, setNewBest] = useState(false);
  const [toast, setToast] = useState("");
  const { localBest, music } = useSaved();

  const me = useQuery({ queryKey: ["me"], queryFn: api.me });
  const wars = useQuery({ queryKey: ["wars"], queryFn: api.wars, refetchInterval: screen === "home" ? 30_000 : false });
  const skin: SkinId = me.data?.skin ?? "classic";
  const best = Math.max(localBest, me.data?.best ?? 0);
  const say = useCallback((text: string) => setToast(text), []);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(""), 2600); return () => clearTimeout(t); }, [toast]);

  const submit = useCallback(async () => {
    const waiting = useSaved.getState().pending;
    if (!waiting) return;
    try {
      const result = await submitPending();
      if (result) queries.setQueryData<Player>(["me"], (p) => p && { ...p, best: result.best, coins: result.coins });
      else say("That score could not be saved");
      void queries.invalidateQueries();
    } catch { say("No connection. Your score will be sent later."); }
  }, [queries, say]);

  // Called by the stage; kept in a ref so the stage is created only once.
  const onDead = useRef(() => {});
  onDead.current = () => {
    const s = stage.current!, final = s.game.score;
    if (runId.current) useSaved.setState({ pending: { id: runId.current, flaps: [...s.flaps] } });
    const record = final > best;
    setNewBest(record);
    if (record) {
      useSaved.setState({ localBest: final });
      setTimeout(() => { sound.best(); void confetti({ particleCount: 90, spread: 75, origin: { y: 0.3 }, disableForReducedMotion: true, zIndex: 50 }); }, 650);
    }
    setTimeout(() => setScreen("over"), 550);
  };
  useEffect(() => {
    const s = new Stage(canvas.current!, {
      onScore: setScore, onCoin: setCollected,
      onState: (state) => (state === "dead" ? onDead.current() : setScreen(state)),
    });
    stage.current = s;
    if (process.env.NODE_ENV === "development") (window as unknown as { zilla?: Stage }).zilla = s; // for local testing
    return () => { s.destroy(); stopMusic(); };
  }, []);
  useEffect(() => { void submit(); }, [submit]); // a score left over from last time
  useEffect(() => { if (stage.current) stage.current.skin = skin; }, [skin]);
  useEffect(() => { if (music && screen !== "home") startMusic(); else stopMusic(); }, [music, screen]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.code !== "Space" && e.code !== "ArrowUp") || (screen !== "ready" && screen !== "playing")) return;
      e.preventDefault(); if (!e.repeat) stage.current?.flap();
    };
    const hide = () => { if (document.hidden) stopMusic(); };
    addEventListener("keydown", key); document.addEventListener("visibilitychange", hide);
    return () => { removeEventListener("keydown", key); document.removeEventListener("visibilitychange", hide); };
  }, [screen]);

  const play = async () => {
    sound.click(); setScreen("starting");
    await submit();
    let seed = Math.floor(Math.random() * 2 ** 31);
    runId.current = null;
    try { const run = await api.startRun(); runId.current = run.id; seed = run.seed; }
    catch (e) { say(e instanceof ApiError && e.status === 0 ? "Offline game: this score won't be ranked" : "Couldn't start a ranked game. Playing unranked."); }
    setScore(0); setCollected(0); setRevivesLeft(MAX_REVIVES); setNewBest(false);
    stage.current?.begin(seed);
  };
  const leave = () => { stage.current!.active = false; setScreen("home"); void submit(); };
  const revive = useMutation({
    mutationFn: () => api.revive(runId.current!),
    onSuccess: ({ coins }) => {
      queries.setQueryData<Player>(["me"], (p) => p && { ...p, coins });
      useSaved.setState({ pending: null });
      setRevivesLeft((n) => n - 1); stage.current?.revive();
    },
    onError: (e) => say(e.message),
  });
  const wear = useMutation({
    mutationFn: (id: SkinId) => api.update({ skin: id }),
    onSuccess: (player) => { queries.setQueryData(["me"], player); sound.coin(); },
    onError: (e) => say(e.message),
  });
  const share = async () => {
    const text = `I scored ${score} on Zilla Rush with ${skin} Zilla. Can you beat me?`, url = location.origin;
    try { if (navigator.share) await navigator.share({ text, url }); else { await navigator.clipboard.writeText(`${text} ${url}`); say("Copied. Paste it anywhere to share."); } }
    catch (e) { if ((e as Error).name !== "AbortError") say("Sharing isn't available here"); }
  };

  return (
    <main className="flex h-dvh justify-center overflow-hidden bg-[radial-gradient(circle_at_50%_35%,#245a78,#10202e_70%)]">
      <div className="relative h-full w-[min(100vw,60dvh)] touch-none overflow-hidden select-none sm:shadow-[0_0_80px_#0009]">
        <canvas ref={canvas} onPointerDown={(e) => { e.preventDefault(); stage.current?.flap(); }} className="absolute inset-0 size-full" aria-label="Zilla Rush. Tap or press space to flap." />
        {(screen === "ready" || screen === "playing") && (
          <div className="pointer-events-none absolute inset-x-0 top-[max(9%,env(safe-area-inset-top))] flex flex-col items-center gap-1" aria-hidden>
            <motion.div key={score} initial={{ scale: score ? 1.45 : 1 }} animate={{ scale: 1 }} className="title-stroke font-display text-7xl font-bold tabular-nums">{score}</motion.div>
            <div className="flex items-center gap-1.5 rounded-full bg-ink/55 px-3 py-0.5 font-bold tabular-nums"><Coin size={16} /> {collected}</div>
          </div>
        )}
        {screen === "ready" && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1, scale: [1, 1.07, 1] }} transition={{ scale: { repeat: Infinity, duration: 1.1 } }} className="pointer-events-none absolute inset-x-0 top-[56%] mx-auto w-fit rounded-full bg-ink/75 px-5 py-2 font-display text-xl font-semibold">Tap to flap</motion.p>}
        {screen === "starting" && <p role="status" className="absolute inset-x-0 top-1/2 mx-auto w-fit rounded-full bg-ink/75 px-5 py-2 font-display text-xl">Getting ready…</p>}
        {screen === "home" && <Home player={me.data} wars={wars.data} offline={wars.isError} skin={skin} best={best} onPlay={play} onSkins={() => { sound.click(); setSkinsOpen(true); }} onSoon={(what) => say(`${what} is coming soon`)} onRetry={() => void queries.refetchQueries()} />}
        {screen === "over" && (
          <GameOver score={score} best={Math.max(best, score)} newBest={newBest} collected={collected} coins={me.data?.coins ?? null} skin={skin} ranked={runId.current !== null}
            revivesLeft={revivesLeft} busy={revive.isPending} onRevive={() => revive.mutate()} onHome={leave} onRetry={play} onShare={share}
            onRewards={async () => { await submit(); router.push("/rewards/"); }} />
        )}
        {skinsOpen && <Skins current={skin} busy={wear.isPending} onPick={(id) => wear.mutate(id)} onClose={() => setSkinsOpen(false)} />}
        <AnimatePresence>{toast && <motion.div key={toast} role="status" popover="manual" ref={(el) => { if (el && !el.matches(":popover-open")) el.showPopover(); }} initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 60, opacity: 0 }} className="panel fixed inset-x-0 top-auto bottom-6 mx-auto w-fit max-w-[90vw] px-5 py-3 text-center font-bold text-white">{toast}</motion.div>}</AnimatePresence>
      </div>
    </main>
  );
}

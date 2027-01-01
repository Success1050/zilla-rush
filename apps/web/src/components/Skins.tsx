"use client";
import { Check } from "lucide-react";
import { SKIN_IDS, type SkinId } from "@zilla/game-core";
import { SKIN_ART, skinName } from "@/game/skins";
import { Modal } from "./Modal";
import { Zilla } from "./Zilla";

export function Skins({ current, busy, onPick, onClose }: { current: SkinId; busy: boolean; onPick(id: SkinId): void; onClose(): void }) {
  return (
    <Modal title="Skins" onClose={onClose}>
      <p className="text-center text-sm text-white/75">Your points go to the team you wear.</p>
      <div className="grid grid-cols-2 gap-2.5 overflow-y-auto pb-1">
        {SKIN_IDS.map((id) => {
          const on = id === current;
          return (
            <div key={id} className={`flex flex-col items-center rounded-2xl border-2 p-2.5 text-center ${on ? "border-gold bg-gold/10" : "border-line bg-ink/40"}`}>
              <Zilla skin={id} size={92} flying={on} />
              <b className="font-display">{skinName(id)}</b>
              <span className="mb-2 flex-1 text-xs text-white/75">{SKIN_ART[id].tag}</span>
              <button disabled={on || busy} onClick={() => onPick(id)} className={`btn w-full text-sm ${on ? "bg-leaf disabled:opacity-100" : "bg-gold text-[#3b2a00]"}`}>{on ? <><Check size={16} /> Wearing</> : "Wear"}</button>
            </div>
          );
        })}
      </div>
    </Modal>
  );
}

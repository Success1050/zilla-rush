import { SKIN_NAMES, type SkinId } from "@zilla/game-core";

export interface SkinArt { tag: string; body: string; shade: string; belly: string; spike: string; extra?: "robo" | "crown" | "band" }
export const SKIN_ART: Record<SkinId, SkinArt> = {
  classic: { tag: "Small wings, big roar", body: "#3cc795", shade: "#23936c", belly: "#e0f8cf", spike: "#f9a825" },
  lava: { tag: "Too hot to handle", body: "#f0553a", shade: "#b52f1c", belly: "#ffd795", spike: "#6b1f14" },
  frost: { tag: "Cool under pressure", body: "#58b6f4", shade: "#2f83c4", belly: "#ecfaff", spike: "#ffffff" },
  robo: { tag: "Built for the skies", body: "#9babbd", shade: "#66788c", belly: "#dde5ec", spike: "#22d3ee", extra: "robo" },
  king: { tag: "Bow before takeoff", body: "#9a6bff", shade: "#6938cf", belly: "#eee2ff", spike: "#ffc531", extra: "crown" },
  shadow: { tag: "Blink and you miss it", body: "#454d68", shade: "#272c40", belly: "#838ca9", spike: "#fb4570", extra: "band" },
};
export const skinName = (id: SkinId) => SKIN_NAMES[id];

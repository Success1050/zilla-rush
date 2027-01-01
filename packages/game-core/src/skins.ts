// Every id here is a team on the Zilla Wars board. Artwork lives in the web app.
export const SKIN_IDS = ["classic", "lava", "frost", "robo", "king", "shadow"] as const;
export type SkinId = (typeof SKIN_IDS)[number];
export const SKIN_NAMES: Record<SkinId, string> = {
  classic: "Classic Zilla",
  lava: "Lava Zilla",
  frost: "Frost Zilla",
  robo: "Robo Zilla",
  king: "King Zilla",
  shadow: "Shadow Zilla",
};

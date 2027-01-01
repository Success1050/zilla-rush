import { create } from "zustand";
import { persist } from "zustand/middleware";

interface Saved {
  token: string | null;
  localBest: number;
  sound: boolean;
  music: boolean;
  /** A finished run the server has not confirmed yet. Kept so closing the app never loses a score. */
  pending: { id: string; flaps: number[] } | null;
}
export const useSaved = create<Saved>()(
  persist((): Saved => ({ token: null, localBest: 0, sound: true, music: true, pending: null }), { name: "zilla-rush" }),
);

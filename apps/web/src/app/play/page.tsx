import type { Metadata } from "next";
import { GameApp } from "@/components/GameApp";
export const metadata: Metadata = { title: "Play" };
export default function Page() { return <GameApp />; }

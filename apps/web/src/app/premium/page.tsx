import type { Metadata } from "next";
import Link from "next/link";
import { Crown } from "lucide-react";
import { SitePage } from "@/components/SitePage";

export const metadata: Metadata = { title: "Premium" };
export default function Page() {
  return (
    <SitePage>
      <div className="panel flex max-w-lg flex-col items-center gap-4 p-8 text-center text-white">
        <Crown size={56} className="text-gold" />
        <h1 className="font-display text-4xl font-bold text-balance">Zilla Rush Premium is coming soon</h1>
        <p className="text-lg">We&apos;re still working out what&apos;s included and the price. Nothing is on sale yet.</p>
        <Link href="/play/" className="btn bg-leaf">Back to the game</Link>
      </div>
    </SitePage>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Gift } from "lucide-react";
import { SitePage } from "@/components/SitePage";

export const metadata: Metadata = { title: "Rewards" };
export default function Page() {
  return (
    <SitePage>
      <div className="panel flex max-w-lg flex-col items-center gap-4 p-8 text-center text-white">
        <Gift size={56} className="text-gold" />
        <h1 className="font-display text-4xl font-bold text-balance">Gift card rewards are coming soon</h1>
        <p className="text-lg">Rewards aren&apos;t open yet. The rules, including who can take part, will be posted here before they start.</p>
        <Link href="/play/" className="btn bg-leaf">Back to the game</Link>
      </div>
    </SitePage>
  );
}

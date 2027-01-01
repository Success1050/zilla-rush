import Link from "next/link";
import type { ReactNode } from "react";

export function SitePage({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-[linear-gradient(#58c4ee,#dff6ff_62%,#58b368_62%,#2f8a4e)] text-ink">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-4">
        <Link href="/" className="title-stroke font-display text-3xl font-bold text-white">Zilla Rush</Link>
        <Link href="/play/" className="btn bg-leaf text-white">Play now</Link>
      </header>
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-5 pb-14">{children}</main>
    </div>
  );
}

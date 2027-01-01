import Link from "next/link";
import { Play } from "lucide-react";
import { SKIN_IDS, SKIN_NAMES } from "@zilla/game-core";
import { SitePage } from "@/components/SitePage";
import { Zilla } from "@/components/Zilla";

export default function Landing() {
  return (
    <SitePage>
      <Zilla skin="classic" size={230} flying />
      <h1 className="text-center font-display text-5xl font-bold text-balance sm:text-6xl">Tiny wings. Big city. One more try.</h1>
      <p className="mt-4 max-w-xl text-center text-lg font-semibold">Flap between the pipes, grab the coins and score for your team. The top Zilla team wins the day.</p>
      <Link href="/play/" className="btn mt-7 min-h-15 bg-leaf px-10 text-2xl text-white"><Play fill="currentColor" /> Play free</Link>
      <section className="panel mt-14 w-full p-6 text-white" aria-labelledby="teams">
        <h2 id="teams" className="text-center font-display text-3xl font-semibold">Pick your team</h2>
        <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">{SKIN_IDS.map((id) => <li key={id} className="flex flex-col items-center font-bold"><Zilla skin={id} size={104} />{SKIN_NAMES[id]}</li>)}</ul>
      </section>
    </SitePage>
  );
}

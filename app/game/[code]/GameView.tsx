import Link from "next/link";
import { LobbyView } from "@/app/components/LobbyView";
import { InGameView } from "@/app/components/InGameView";
import { FinishedView } from "@/app/components/FinishedView";
import { RefreshOnInterval } from "./RefreshOnInterval";
import type { GameView as GameViewType } from "@/lib/game";

export function GameView({ view, playerId }: { view: GameViewType; playerId: string }) {
  const me = view.players.find((p) => p.id === playerId);
  if (!me) {
    return (
      <main className="flex flex-1 items-center justify-center px-6 py-12 text-center text-sm text-zinc-500">
        Du bist nicht (mehr) Teil dieses Spiels.
      </main>
    );
  }

  return (
    <main className="flex flex-1 flex-col">
      <header className="border-b border-zinc-200 bg-white/80 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/80">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-6 py-4">
          <Link href="/" className="flex items-center gap-2 text-lg font-semibold">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-red-900 text-base font-black text-white shadow-sm">
              G
            </span>
            GotYa
          </Link>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-zinc-500">Code</span>
            <span className="rounded-md bg-zinc-900 px-2.5 py-1 font-mono text-base font-bold tracking-[0.3em] text-white dark:bg-zinc-100 dark:text-zinc-900">
              {view.game.code}
            </span>
          </div>
        </div>
      </header>

      <section className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-6 py-8">
        {view.game.status === "lobby" && (
          <LobbyView view={view} meId={me.id} />
        )}
        {view.game.status === "active" && (
          <InGameView view={view} meId={me.id} />
        )}
        {view.game.status === "finished" && (
          <FinishedView view={view} meId={me.id} />
        )}
      </section>

      <RefreshOnInterval ms={4000} />
    </main>
  );
}

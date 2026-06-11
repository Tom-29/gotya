"use client";

import { useState, useTransition } from "react";
import { restartGameAction } from "@/app/actions/game";
import type { GameView } from "@/lib/game";

export function FinishedView({ view, meId }: { view: GameView; meId: string }) {
  const me = view.players.find((p) => p.id === meId)!;
  const isHost = me.isHost;
  const winner = view.players.find((p) => p.id === view.game.winnerPlayerId);
  const ranking = [...view.players].sort(
    (a, b) => b.eliminationCount - a.eliminationCount || a.joinedAt.getTime() - b.joinedAt.getTime(),
  );
  const startTime = view.game.startedAt ? new Date(view.game.startedAt) : null;
  const endTime = view.game.finishedAt ? new Date(view.game.finishedAt) : null;
  const duration =
    startTime && endTime
      ? Math.max(1, Math.round((endTime.getTime() - startTime.getTime()) / 60000))
      : 0;
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const onRestart = (formData: FormData) => {
    setError(null);
    startTransition(async () => {
      const res = await restartGameAction(formData);
      if (!res.ok) setError(res.error);
    });
  };

  return (
    <>
      <header className="rounded-2xl border border-amber-300 bg-gradient-to-br from-amber-100 to-amber-50 p-6 text-center shadow-sm dark:border-amber-900 dark:from-amber-950/50 dark:to-amber-950/10">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-amber-700 dark:text-amber-300">
          Spiel beendet
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
          {winner ? `${winner.name} gewinnt!` : "Spiel beendet"}
        </h1>
        {winner && winner.id === meId && (
          <p className="mt-2 text-sm text-amber-800 dark:text-amber-200">
            Glückwunsch – du hast überlebt.
          </p>
        )}
      </header>

      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="text-lg font-semibold">Rangliste</h2>
        <ol className="mt-3 space-y-2 text-sm">
          {ranking.map((p, idx) => (
            <li
              key={p.id}
              className={`flex items-center justify-between rounded-md border px-3 py-2 ${
                winner && p.id === winner.id
                  ? "border-amber-300 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/30"
                  : "border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950"
              }`}
            >
              <span className="flex items-center gap-3">
                <span className="w-6 text-center font-mono text-base font-bold">
                  {idx + 1}
                </span>
                <span className="font-medium">{p.name}</span>
                {winner && p.id === winner.id && (
                  <span className="rounded-full bg-amber-200 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-900 dark:bg-amber-900 dark:text-amber-100">
                    Sieger
                  </span>
                )}
                {p.id === meId && (
                  <span className="rounded-full bg-zinc-200 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                    Du
                  </span>
                )}
              </span>
              <span className="text-xs text-zinc-500">
                {p.eliminationCount} {p.eliminationCount === 1 ? "Kill" : "Kills"}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        <Stat label="Spieler" value={String(view.players.length)} />
        <Stat label="Eliminierungen" value={String(view.eliminations.length)} />
        <Stat label="Dauer" value={duration > 0 ? `${duration} Min.` : "–"} />
      </section>

      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="text-lg font-semibold">Eliminierungen</h2>
        <ol className="mt-3 space-y-2 text-sm">
          {view.eliminations.map((e) => {
            const killer = view.players.find((p) => p.id === e.killerId);
            const victim = view.players.find((p) => p.id === e.victimId);
            return (
              <li
                key={e.id}
                className="flex items-center justify-between rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-950"
              >
                <span>
                  <span className="font-medium">{killer?.name}</span> hat{" "}
                  <span className="font-medium">{victim?.name}</span> eliminiert
                  {e.object ? ` mit ${e.object}` : ""}
                  {e.location ? ` in ${e.location}` : ""}.
                </span>
                <span className="text-xs text-zinc-500">#{e.orderIndex}</span>
              </li>
            );
          })}
        </ol>
      </section>

      {isHost ? (
        <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <form action={onRestart} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <input type="hidden" name="gameId" value={view.game.id} />
            <input type="hidden" name="hostId" value={meId} />
            <div>
              <h2 className="text-lg font-semibold">Neue Runde starten</h2>
              <p className="text-sm text-zinc-500">
                Die gleichen Spieler treten mit einem neuen Zielkreis erneut an.
              </p>
            </div>
            <button
              type="submit"
              disabled={pending}
              className="inline-flex items-center justify-center gap-2 rounded-md bg-red-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-red-800 disabled:opacity-60"
            >
              {pending ? "Starte …" : "Neue Runde"}
            </button>
          </form>
          {error && (
            <p className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
              {error}
            </p>
          )}
        </section>
      ) : (
        <p className="rounded-2xl border border-dashed border-zinc-300 p-4 text-center text-sm text-zinc-500 dark:border-zinc-700">
          Warte, bis der Spielleiter eine neue Runde startet.
        </p>
      )}
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-4 text-center shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <p className="text-xs uppercase tracking-widest text-zinc-500">{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
    </div>
  );
}

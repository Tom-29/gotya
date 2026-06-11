"use client";

import { useTransition, useState } from "react";
import { confirmKillAsKillerAction, confirmKillAsVictimAction } from "@/app/actions/game";
import type { GameView, Player } from "@/lib/game";

export function InGameView({ view, meId }: { view: GameView; meId: string }) {
  const me = view.players.find((p) => p.id === meId)!;
  const aliveCount = view.players.filter((p) => p.isAlive).length;
  const target: Player | null = me.currentTargetId
    ? view.players.find((p) => p.id === me.currentTargetId) ?? null
    : null;
  const currentKiller: Player | null = view.players.find(
    (p) => p.currentTargetId === meId,
  ) ?? null;

  const myKillerPending = view.pendingKills.find(
    (pk) => pk.killerId === meId && pk.victimId === me.currentTargetId,
  );
  const myVictimPending = currentKiller
    ? view.pendingKills.find(
        (pk) => pk.killerId === currentKiller.id && pk.victimId === meId,
      )
    : undefined;

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Mörderlis</h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Noch {aliveCount} Spieler im Spiel.
          </p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full bg-red-100 px-3 py-1 text-xs font-medium text-red-800 dark:bg-red-950/40 dark:text-red-200">
          <span className="h-2 w-2 animate-pulse rounded-full bg-red-600" />
          Status: Aktiv
        </span>
      </header>

      <PendingKillsBanner
        view={view}
        myKillerPending={myKillerPending}
        myVictimPending={myVictimPending}
      />

      {me.isAlive ? (
        <MissionCard
          view={view}
          me={me}
          target={target}
          currentKiller={currentKiller}
          killerConfirmed={!!myKillerPending?.killerConfirmed}
          victimConfirmed={!!myVictimPending?.victimConfirmed}
        />
      ) : (
        <EliminatedCard me={me} view={view} />
      )}

      <PlayerRoster view={view} meId={meId} />

      <EliminationLog view={view} />
    </>
  );
}

function PendingKillsBanner({
  view,
  myKillerPending,
  myVictimPending,
}: {
  view: GameView;
  myKillerPending: GameView["pendingKills"][number] | undefined;
  myVictimPending: GameView["pendingKills"][number] | undefined;
}) {
  const messages: { id: string; title: string; body?: string }[] = [];
  if (myKillerPending) {
    const victim = view.players.find((p) => p.id === myKillerPending.victimId);
    if (myKillerPending.victimConfirmed) {
      messages.push({
        id: myKillerPending.id,
        title: `${victim?.name ?? "Opfer"} hat die Eliminierung bestätigt.`,
        body: "Beide Bestätigungen liegen vor – die Eliminierung wird verarbeitet.",
      });
    } else {
      messages.push({
        id: myKillerPending.id,
        title: `Du hast gemeldet, ${victim?.name ?? "dein Opfer"} eliminiert zu haben.`,
        body: `Warte auf die Bestätigung von ${victim?.name}.`,
      });
    }
  }
  if (myVictimPending) {
    const killer = view.players.find((p) => p.id === myVictimPending.killerId);
    if (myVictimPending.killerConfirmed) {
      messages.push({
        id: myVictimPending.id,
        title: `${killer?.name ?? "Jemand"} meldet, dich eliminiert zu haben.`,
        body: "Bestätige unten, dass die Eliminierung stimmt.",
      });
    } else {
      messages.push({
        id: myVictimPending.id,
        title: "Du hast deine Eliminierung gemeldet.",
        body: `Warte auf die Bestätigung von ${killer?.name}.`,
      });
    }
  }
  if (messages.length === 0) return null;
  return (
    <section className="space-y-2">
      {messages.map((m) => (
        <div
          key={m.id}
          className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 shadow-sm dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100"
        >
          <p className="font-semibold">{m.title}</p>
          {m.body && <p className="mt-1 text-amber-800/80 dark:text-amber-200/80">{m.body}</p>}
        </div>
      ))}
    </section>
  );
}

function MissionCard({
  view,
  me,
  target,
  currentKiller,
  killerConfirmed,
  victimConfirmed,
}: {
  view: GameView;
  me: Player;
  target: Player | null;
  currentKiller: Player | null;
  killerConfirmed: boolean;
  victimConfirmed: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const onKiller = (formData: FormData) => {
    setError(null);
    startTransition(async () => {
      const res = await confirmKillAsKillerAction(formData);
      if (!res.ok) setError(res.error);
    });
  };
  const onVictim = (formData: FormData) => {
    setError(null);
    startTransition(async () => {
      const res = await confirmKillAsVictimAction(formData);
      if (!res.ok) setError(res.error);
    });
  };

  if (!target) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
        Du hast aktuell kein Ziel. Warte, bis dein Mörder ausscheidet.
      </div>
    );
  }
  const needsObject = me.currentObject !== null;
  const needsLocation = me.currentLocation !== null;

  const canConfirmKill = !killerConfirmed;
  const canConfirmDeath = !victimConfirmed;

  return (
    <section className="space-y-4">
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-red-700 dark:text-red-300">
          Mein Auftrag
        </h2>
        <div className="mt-3 space-y-4">
          <div>
            <p className="text-xs text-zinc-500">Mein Opfer</p>
            <p className="text-3xl font-bold tracking-tight">{target.name}</p>
          </div>
          {needsObject && (
            <div>
              <p className="text-xs text-zinc-500">Objekt</p>
              <p className="text-xl font-semibold">{me.currentObject}</p>
            </div>
          )}
          {needsLocation && (
            <div>
              <p className="text-xs text-zinc-500">Ort</p>
              <p className="text-xl font-semibold">{me.currentLocation}</p>
            </div>
          )}
        </div>
      </div>

      {error && (
        <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
          {error}
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        {canConfirmKill ? (
          <form action={onKiller}>
            <input type="hidden" name="gameId" value={view.game.id} />
            <input type="hidden" name="playerId" value={me.id} />
            <button
              type="submit"
              disabled={pending}
              className="w-full rounded-md bg-red-900 px-3 py-3 text-sm font-semibold text-white shadow-sm hover:bg-red-800 disabled:opacity-60"
            >
              {pending ? "Übermittle …" : "Ich habe getötet"}
            </button>
          </form>
        ) : (
          <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-3 text-center text-sm font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">
            Tötung gemeldet ✓
          </div>
        )}
        {canConfirmDeath ? (
          <form action={onVictim}>
            <input type="hidden" name="gameId" value={view.game.id} />
            <input type="hidden" name="playerId" value={me.id} />
            <button
              type="submit"
              disabled={pending || !currentKiller}
              className="w-full rounded-md bg-zinc-900 px-3 py-3 text-sm font-semibold text-white shadow-sm hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
            >
              {pending ? "Übermittle …" : "Ich wurde getötet"}
            </button>
          </form>
        ) : (
          <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-3 text-center text-sm font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">
            Tod gemeldet ✓
          </div>
        )}
      </div>
    </section>
  );
}

function EliminatedCard({
  me,
  view,
}: {
  me: Player;
  view: GameView;
}) {
  const myDeath = view.eliminations.find((e) => e.victimId === me.id);
  const killer = myDeath
    ? view.players.find((p) => p.id === myDeath.killerId)
    : null;
  return (
    <section className="rounded-2xl border border-zinc-300 bg-zinc-100 p-5 shadow-sm dark:border-zinc-700 dark:bg-zinc-900">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-zinc-500">
        Ausgeschieden
      </h2>
      <p className="mt-3 text-2xl font-bold tracking-tight">
        Du bist nicht mehr im Spiel.
      </p>
      {killer && (
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Eliminiert von {killer.name}
          {myDeath?.object ? ` mit ${myDeath.object}` : ""}
          {myDeath?.location ? ` in ${myDeath.location}` : ""}.
        </p>
      )}
    </section>
  );
}

function PlayerRoster({ view, meId }: { view: GameView; meId: string }) {
  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <header className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Spieler</h2>
        <span className="text-sm text-zinc-500">
          {view.players.filter((p) => p.isAlive).length} von {view.players.length} aktiv
        </span>
      </header>
      <ul className="grid gap-2 sm:grid-cols-2">
        {view.players.map((p) => (
          <li
            key={p.id}
            className={`flex items-center justify-between rounded-md border px-3 py-2 text-sm ${
              p.isAlive
                ? "border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950"
                : "border-zinc-200 bg-zinc-100 text-zinc-500 line-through dark:border-zinc-800 dark:bg-zinc-900"
            }`}
          >
            <span className="flex items-center gap-2">
              <span className={`h-2 w-2 rounded-full ${p.isAlive ? "bg-emerald-500" : "bg-zinc-400"}`} />
              <span className="font-medium">{p.name}</span>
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
      </ul>
    </section>
  );
}

function EliminationLog({ view }: { view: GameView }) {
  if (view.eliminations.length === 0) {
    return (
      <section className="rounded-2xl border border-dashed border-zinc-300 p-5 text-center text-sm text-zinc-500 dark:border-zinc-700">
        Noch keine Eliminierungen.
      </section>
    );
  }
  return (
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
  );
}

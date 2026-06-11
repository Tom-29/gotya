"use client";

import { useState, useTransition } from "react";
import { startGameAction, updateSettingsAction } from "@/app/actions/game";
import type { GameMode, GameView } from "@/lib/game";
import { MIN_PLAYERS } from "@/lib/game-types";

const MODES: { value: GameMode; label: string; desc: string }[] = [
  { value: "standard", label: "Standard", desc: "Nur ein Opfer." },
  { value: "object", label: "Objekt", desc: "Opfer + Objekt." },
  { value: "location", label: "Ort", desc: "Opfer + Ort." },
  { value: "combination", label: "Kombination", desc: "Opfer + Objekt + Ort." },
];

export function LobbyView({ view, meId }: { view: GameView; meId: string }) {
  const me = view.players.find((p) => p.id === meId)!;
  const isHost = me.isHost;
  const canStart = view.players.length >= MIN_PLAYERS;

  const [copied, setCopied] = useState(false);
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <>
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Warteraum</h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          {isHost
            ? "Teile den Spielcode und starte das Spiel, sobald alle bereit sind."
            : "Warte, bis der Spielleiter das Spiel startet."}
        </p>
      </header>

      <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-widest text-zinc-500">Spielcode</p>
            <p className="font-mono text-3xl font-bold tracking-[0.3em]">{view.game.code}</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              Status: Warteraum
            </span>
            <button
              type="button"
              onClick={copyLink}
              className="rounded-md border border-zinc-300 px-3 py-1.5 text-xs font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
            >
              {copied ? "Kopiert!" : "Link kopieren"}
            </button>
          </div>
        </div>
      </div>

      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <header className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Spieler</h2>
          <span className="text-sm text-zinc-500">
            {view.players.length} {view.players.length === 1 ? "Spieler" : "Spieler"}
          </span>
        </header>
        <ul className="grid gap-2 sm:grid-cols-2">
          {view.players.map((p) => (
            <li
              key={p.id}
              className="flex items-center justify-between rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
            >
              <span className="flex items-center gap-2">
                <span className="font-medium">{p.name}</span>
                {p.id === meId && (
                  <span className="rounded-full bg-zinc-200 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                    Du
                  </span>
                )}
              </span>
              {p.isHost && (
                <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-red-800 dark:bg-red-950/40 dark:text-red-200">
                  Spielleiter
                </span>
              )}
            </li>
          ))}
        </ul>
      </section>

      {isHost ? (
        <SettingsForm view={view} canStart={canStart} />
      ) : (
        <div className="rounded-2xl border border-dashed border-zinc-300 p-5 text-sm text-zinc-500 dark:border-zinc-700">
          {canStart
            ? "Sobald der Spielleiter startet, erhält jeder Spieler seinen Auftrag."
            : `Es werden mindestens ${MIN_PLAYERS} Spieler benötigt.`}
        </div>
      )}
    </>
  );
}

function SettingsForm({ view, canStart }: { view: GameView; canStart: boolean }) {
  const [mode, setMode] = useState<GameMode>(view.game.mode);
  const [useDefaultObjects, setUseDefaultObjects] = useState(
    view.game.defaultObjects.length > 0 && isDefaultList(view.game.defaultObjects, "object"),
  );
  const [useDefaultLocations, setUseDefaultLocations] = useState(
    view.game.defaultLocations.length > 0 && isDefaultList(view.game.defaultLocations, "location"),
  );
  const [customObjectsText, setCustomObjectsText] = useState(
    view.game.defaultObjects.join("\n"),
  );
  const [customLocationsText, setCustomLocationsText] = useState(
    view.game.defaultLocations.join("\n"),
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const needsObject = mode === "object" || mode === "combination";
  const needsLocation = mode === "location" || mode === "combination";

  const onSave = (formData: FormData) => {
    formData.set("mode", mode);
    if (useDefaultObjects) formData.set("useDefaultObjects", "on");
    if (useDefaultLocations) formData.set("useDefaultLocations", "on");
    formData.set("customObjects", customObjectsText);
    formData.set("customLocations", customLocationsText);
    setError(null);
    startTransition(async () => {
      const result = await updateSettingsAction(formData);
      if (!result.ok) setError(result.error);
    });
  };

  const onStart = (formData: FormData) => {
    setError(null);
    startTransition(async () => {
      const result = await startGameAction(formData);
      if (!result.ok) setError(result.error);
    });
  };

  return (
    <section className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <header>
        <h2 className="text-lg font-semibold">Spieleinstellungen</h2>
        <p className="text-xs text-zinc-500">
          Wähle einen Modus und optional eigene Listen.
        </p>
      </header>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Modus</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {MODES.map((m) => {
            const active = m.value === mode;
            return (
              <button
                type="button"
                key={m.value}
                onClick={() => setMode(m.value)}
                className={`flex items-start gap-3 rounded-md border px-3 py-2 text-left text-sm transition ${
                  active
                    ? "border-red-700 bg-red-50 dark:border-red-500 dark:bg-red-950/40"
                    : "border-zinc-200 hover:border-zinc-300 dark:border-zinc-800 dark:hover:border-zinc-700"
                }`}
              >
                <span
                  className={`mt-0.5 inline-block h-3 w-3 flex-shrink-0 rounded-full border ${
                    active ? "border-red-700 bg-red-700" : "border-zinc-400"
                  }`}
                  aria-hidden
                />
                <span className="flex flex-col">
                  <span className="font-medium">{m.label}</span>
                  <span className="text-xs text-zinc-500">{m.desc}</span>
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {needsObject && (
        <ListEditor
          label="Objekte"
          rows={4}
          value={customObjectsText}
          onChange={setCustomObjectsText}
          useDefault={useDefaultObjects}
          onToggleDefault={setUseDefaultObjects}
          defaultHint="Löffel, Buch, Schlüssel, Ball, Stift, Becher, Karte, Münze"
        />
      )}

      {needsLocation && (
        <ListEditor
          label="Orte"
          rows={4}
          value={customLocationsText}
          onChange={setCustomLocationsText}
          useDefault={useDefaultLocations}
          onToggleDefault={setUseDefaultLocations}
          defaultHint="Küche, Wohnzimmer, Garten, Büro, Badezimmer, Schlafzimmer, Balkon, Garage"
        />
      )}

      {error && (
        <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
          {error}
        </p>
      )}

      <form
        action={onSave}
        className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end"
      >
        <input type="hidden" name="gameId" value={view.game.id} />
        <input type="hidden" name="hostId" value={view.players.find((p) => p.isHost)?.id ?? ""} />
        <button
          type="submit"
          disabled={pending}
          className="rounded-md border border-zinc-300 px-3 py-2 text-sm font-medium hover:bg-zinc-100 disabled:opacity-60 dark:border-zinc-700 dark:hover:bg-zinc-800"
        >
          {pending ? "Speichere …" : "Einstellungen speichern"}
        </button>
      </form>

      <form action={onStart} className="border-t border-zinc-200 pt-4 dark:border-zinc-800">
        <input type="hidden" name="gameId" value={view.game.id} />
        <input type="hidden" name="hostId" value={view.players.find((p) => p.isHost)?.id ?? ""} />
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {canStart
              ? "Sobald du startest, erhält jeder Spieler seinen Auftrag."
              : `Es werden mindestens ${MIN_PLAYERS} Spieler benötigt.`}
          </p>
          <button
            type="submit"
            disabled={!canStart || pending}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-red-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending ? "Starte …" : "Spiel starten"}
          </button>
        </div>
      </form>
    </section>
  );
}

function ListEditor({
  label,
  rows,
  value,
  onChange,
  useDefault,
  onToggleDefault,
  defaultHint,
}: {
  label: string;
  rows: number;
  value: string;
  onChange: (v: string) => void;
  useDefault: boolean;
  onToggleDefault: (v: boolean) => void;
  defaultHint: string;
}) {
  return (
    <div className="rounded-md border border-zinc-200 p-3 dark:border-zinc-800">
      <label className="flex items-center gap-2 text-sm font-medium">
        <input
          type="checkbox"
          checked={useDefault}
          onChange={(e) => onToggleDefault(e.target.checked)}
        />
        <span>Vorgegebene {label} verwenden</span>
      </label>
      {!useDefault && (
        <>
          <textarea
            value={value}
            onChange={(e) => onChange(e.target.value)}
            rows={rows}
            placeholder={`Ein ${label} pro Zeile`}
            className="mt-2 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-red-700 focus:outline-none focus:ring-1 focus:ring-red-700 dark:border-zinc-700 dark:bg-zinc-950"
          />
          <p className="mt-1 text-xs text-zinc-500">Standard: {defaultHint}</p>
        </>
      )}
    </div>
  );
}

function isDefaultList(list: string[], kind: "object" | "location"): boolean {
  const defaults = kind === "object"
    ? ["Löffel", "Buch", "Schlüssel", "Ball", "Stift", "Becher", "Karte", "Münze"]
    : ["Küche", "Wohnzimmer", "Garten", "Büro", "Badezimmer", "Schlafzimmer", "Balkon", "Garage"];
  if (list.length !== defaults.length) return false;
  const sortedList = [...list].sort().join("|");
  const sortedDefaults = [...defaults].sort().join("|");
  return sortedList === sortedDefaults;
}

"use client";

import { useActionState, useState } from "react";
import { createGameAction, type ActionResult } from "@/app/actions/game";
import { DEFAULT_LOCATIONS, DEFAULT_OBJECTS } from "@/lib/game-types";

const MODES = [
  { value: "standard", label: "Standard", desc: "Nur ein Opfer." },
  { value: "object", label: "Objekt", desc: "Opfer + Objekt." },
  { value: "location", label: "Ort", desc: "Opfer + Ort." },
  { value: "combination", label: "Kombination", desc: "Opfer + Objekt + Ort." },
] as const;

const initialState: ActionResult | null = null;

export function CreateGameForm() {
  const [state, formAction, pending] = useActionState(
    async (_prev: ActionResult | null, formData: FormData) => createGameAction(formData),
    initialState,
  );
  const [mode, setMode] = useState<(typeof MODES)[number]["value"]>("standard");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [useDefaultObjects, setUseDefaultObjects] = useState(true);
  const [useDefaultLocations, setUseDefaultLocations] = useState(true);

  const needsObject = mode === "object" || mode === "combination";
  const needsLocation = mode === "location" || mode === "combination";

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label htmlFor="create-name" className="block text-sm font-medium">
          Dein Name
        </label>
        <input
          id="create-name"
          name="name"
          type="text"
          required
          minLength={2}
          maxLength={24}
          autoComplete="off"
          placeholder="z.B. Anna"
          className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-red-700 focus:outline-none focus:ring-1 focus:ring-red-700 dark:border-zinc-700 dark:bg-zinc-950"
        />
      </div>

      <fieldset className="space-y-2">
        <legend className="block text-sm font-medium">Spielmodus</legend>
        <input type="hidden" name="mode" value={mode} />
        <div className="grid gap-2">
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

      {(needsObject || needsLocation) && (
        <div className="rounded-md border border-zinc-200 dark:border-zinc-800">
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="flex w-full items-center justify-between px-3 py-2 text-sm font-medium"
          >
            Eigene Listen (optional)
            <span className="text-xs text-zinc-500">{showAdvanced ? "ausblenden" : "anzeigen"}</span>
          </button>
          {showAdvanced && (
            <div className="space-y-3 border-t border-zinc-200 p-3 text-sm dark:border-zinc-800">
              {needsObject && (
                <div>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      name="useDefaultObjects"
                      checked={useDefaultObjects}
                      onChange={(e) => setUseDefaultObjects(e.target.checked)}
                    />
                    <span>Vorgegebene Objekte verwenden</span>
                  </label>
                  {!useDefaultObjects && (
                    <>
                      <textarea
                        name="customObjects"
                        rows={4}
                        placeholder={`Ein Objekt pro Zeile\nz.B.\n${DEFAULT_OBJECTS.slice(0, 3).join("\n")}`}
                        className="mt-2 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-red-700 focus:outline-none focus:ring-1 focus:ring-red-700 dark:border-zinc-700 dark:bg-zinc-950"
                      />
                      <p className="mt-1 text-xs text-zinc-500">
                        Standard: {DEFAULT_OBJECTS.join(", ")}
                      </p>
                    </>
                  )}
                </div>
              )}
              {needsLocation && (
                <div>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      name="useDefaultLocations"
                      checked={useDefaultLocations}
                      onChange={(e) => setUseDefaultLocations(e.target.checked)}
                    />
                    <span>Vorgegebene Orte verwenden</span>
                  </label>
                  {!useDefaultLocations && (
                    <>
                      <textarea
                        name="customLocations"
                        rows={4}
                        placeholder={`Ein Ort pro Zeile\nz.B.\n${DEFAULT_LOCATIONS.slice(0, 3).join("\n")}`}
                        className="mt-2 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-red-700 focus:outline-none focus:ring-1 focus:ring-red-700 dark:border-zinc-700 dark:bg-zinc-950"
                      />
                      <p className="mt-1 text-xs text-zinc-500">
                        Standard: {DEFAULT_LOCATIONS.join(", ")}
                      </p>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {state && !state.ok && (
        <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-red-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-red-800 disabled:opacity-60"
      >
        {pending ? "Erstelle …" : "Spiel erstellen"}
      </button>
    </form>
  );
}

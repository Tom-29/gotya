"use client";

import { useActionState } from "react";
import { joinGameAction, type ActionResult } from "@/app/actions/game";

const initialState: ActionResult | null = null;

export function JoinGameForm() {
  const [state, formAction, pending] = useActionState(
    async (_prev: ActionResult | null, formData: FormData) => joinGameAction(formData),
    initialState,
  );

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label htmlFor="join-code" className="block text-sm font-medium">
          Spielcode
        </label>
        <input
          id="join-code"
          name="code"
          type="text"
          required
          minLength={4}
          maxLength={8}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          placeholder="ABC123"
          className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-center font-mono text-lg uppercase tracking-[0.4em] shadow-sm focus:border-red-700 focus:outline-none focus:ring-1 focus:ring-red-700 dark:border-zinc-700 dark:bg-zinc-950"
        />
      </div>
      <div>
        <label htmlFor="join-name" className="block text-sm font-medium">
          Dein Name
        </label>
        <input
          id="join-name"
          name="name"
          type="text"
          required
          minLength={2}
          maxLength={24}
          autoComplete="off"
          placeholder="z.B. Ben"
          className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-red-700 focus:outline-none focus:ring-1 focus:ring-red-700 dark:border-zinc-700 dark:bg-zinc-950"
        />
      </div>

      {state && !state.ok && (
        <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-zinc-800 disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
      >
        {pending ? "Trete bei …" : "Beitreten"}
      </button>
    </form>
  );
}

"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  GameError,
  confirmKillAsKiller,
  confirmKillAsVictim,
  createGame,
  joinGame,
  restartGame,
  startGame,
  updateSettings,
} from "@/lib/game";
import type { GameMode } from "@/lib/game";
import { newPlayerId, setPlayerId } from "@/lib/session";

export type ActionResult = { ok: true } | { ok: false; error: string };

function toErrorResult(err: unknown): ActionResult {
  if (err instanceof GameError) {
    return { ok: false, error: err.message };
  }
  console.error("Action error", err);
  return { ok: false, error: "Unerwarteter Fehler. Bitte erneut versuchen." };
}

function parseList(input: string): string[] {
  return input
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

export async function createGameAction(formData: FormData): Promise<ActionResult> {
  const name = String(formData.get("name") ?? "").trim();
  const mode = (String(formData.get("mode") ?? "standard") as GameMode);
  const customObjects = parseList(String(formData.get("customObjects") ?? ""));
  const customLocations = parseList(String(formData.get("customLocations") ?? ""));

  const playerId = newPlayerId();

  let target: string;
  try {
    const view = await createGame(name, playerId, mode, customObjects, customLocations);
    await setPlayerId(playerId);
    revalidatePath(`/game/${view.game.code}`);
    target = `/game/${view.game.code}`;
  } catch (err) {
    return toErrorResult(err);
  }
  redirect(target);
}

export async function joinGameAction(formData: FormData): Promise<ActionResult> {
  const code = String(formData.get("code") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  if (!code) return { ok: false, error: "Bitte einen Spielcode eingeben." };

  const playerId = newPlayerId();

  let target: string;
  try {
    const view = await joinGame(code, name, playerId);
    await setPlayerId(playerId);
    revalidatePath(`/game/${view.game.code}`);
    target = `/game/${view.game.code}`;
  } catch (err) {
    return toErrorResult(err);
  }
  redirect(target);
}

export async function updateSettingsAction(formData: FormData): Promise<ActionResult> {
  const gameId = String(formData.get("gameId") ?? "");
  const hostId = String(formData.get("hostId") ?? "");
  const mode = String(formData.get("mode") ?? "standard") as GameMode;
  const customObjects = parseList(String(formData.get("customObjects") ?? ""));
  const customLocations = parseList(String(formData.get("customLocations") ?? ""));
  const useDefaultObjects = formData.get("useDefaultObjects") === "on";
  const useDefaultLocations = formData.get("useDefaultLocations") === "on";

  try {
    const view = await updateSettings(gameId, hostId, {
      mode,
      defaultObjects: useDefaultObjects ? [] : customObjects,
      defaultLocations: useDefaultLocations ? [] : customLocations,
    });
    revalidatePath(`/game/${view.game.code}`);
    return { ok: true };
  } catch (err) {
    return toErrorResult(err);
  }
}

export async function startGameAction(formData: FormData): Promise<ActionResult> {
  const gameId = String(formData.get("gameId") ?? "");
  const hostId = String(formData.get("hostId") ?? "");
  try {
    const view = await startGame(gameId, hostId);
    revalidatePath(`/game/${view.game.code}`);
    return { ok: true };
  } catch (err) {
    return toErrorResult(err);
  }
}

export async function confirmKillAsKillerAction(formData: FormData): Promise<ActionResult> {
  const gameId = String(formData.get("gameId") ?? "");
  const playerId = String(formData.get("playerId") ?? "");
  try {
    const view = await confirmKillAsKiller(gameId, playerId);
    revalidatePath(`/game/${view.game.code}`);
    return { ok: true };
  } catch (err) {
    return toErrorResult(err);
  }
}

export async function confirmKillAsVictimAction(formData: FormData): Promise<ActionResult> {
  const gameId = String(formData.get("gameId") ?? "");
  const playerId = String(formData.get("playerId") ?? "");
  try {
    const view = await confirmKillAsVictim(gameId, playerId);
    revalidatePath(`/game/${view.game.code}`);
    return { ok: true };
  } catch (err) {
    return toErrorResult(err);
  }
}

export async function restartGameAction(formData: FormData): Promise<ActionResult> {
  const gameId = String(formData.get("gameId") ?? "");
  const hostId = String(formData.get("hostId") ?? "");
  try {
    const view = await restartGame(gameId, hostId);
    revalidatePath(`/game/${view.game.code}`);
    return { ok: true };
  } catch (err) {
    return toErrorResult(err);
  }
}

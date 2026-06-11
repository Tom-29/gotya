import "server-only";
import { cookies } from "next/headers";
import { randomUUID } from "node:crypto";

const COOKIE_NAME = "gotya_player_id";
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

export async function getPlayerId(): Promise<string | null> {
  const store = await cookies();
  return store.get(COOKIE_NAME)?.value ?? null;
}

export async function setPlayerId(id: string): Promise<void> {
  const store = await cookies();
  store.set(COOKIE_NAME, id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: ONE_YEAR_SECONDS,
    secure: process.env.NODE_ENV === "production",
  });
}

export async function clearPlayerId(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export function newPlayerId(): string {
  return randomUUID();
}

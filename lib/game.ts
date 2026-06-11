import "server-only";
import { and, eq, sql } from "drizzle-orm";
import type { InferSelectModel } from "drizzle-orm";
import { customAlphabet } from "nanoid";
import { getDb, schema, type Db, type DbTransaction } from "./db/client";
import {
  DEFAULT_LOCATIONS,
  DEFAULT_OBJECTS,
  MAX_PLAYERS,
  MIN_PLAYERS,
} from "./game-types";

const GAME_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const generateGameCode = customAlphabet(GAME_CODE_ALPHABET, 6);

export type Game = InferSelectModel<typeof schema.games>;
export type Player = InferSelectModel<typeof schema.players>;
export type PendingKill = InferSelectModel<typeof schema.pendingKills>;
export type Elimination = InferSelectModel<typeof schema.eliminations>;

export type GameMode = Game["mode"];
export type GameStatus = Game["status"];

export interface GameView {
  game: Game;
  players: Player[];
  pendingKills: PendingKill[];
  eliminations: Elimination[];
}

export class GameError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

function uniqueViolation(err: unknown): boolean {
  return Boolean(
    err && typeof err === "object" && "code" in err && (err as { code?: string }).code === "23505",
  );
}

function sanitizeName(name: string): string {
  return name.trim().slice(0, 24);
}

function pickRandom<T>(items: T[]): T | null {
  if (items.length === 0) return null;
  return items[Math.floor(Math.random() * items.length)];
}

function shuffle<T>(input: T[]): T[] {
  const arr = [...input];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function needsObject(mode: GameMode): boolean {
  return mode === "object" || mode === "combination";
}

function needsLocation(mode: GameMode): boolean {
  return mode === "location" || mode === "combination";
}

interface Assignment {
  playerId: string;
  targetId: string;
  object: string | null;
  location: string | null;
}

function buildAssignments(
  playerIds: string[],
  mode: GameMode,
  objects: string[],
  locations: string[],
): Assignment[] {
  const shuffled = shuffle(playerIds);
  return shuffled.map((playerId, index) => ({
    playerId,
    targetId: shuffled[(index + 1) % shuffled.length],
    object: needsObject(mode) ? pickRandom(objects) : null,
    location: needsLocation(mode) ? pickRandom(locations) : null,
  }));
}

async function loadGameView(db: Db, game: Game): Promise<GameView> {
  const [players, pendingKills, eliminations] = await Promise.all([
    db.select().from(schema.players).where(eq(schema.players.gameId, game.id)).orderBy(schema.players.joinedAt),
    db
      .select()
      .from(schema.pendingKills)
      .where(and(eq(schema.pendingKills.gameId, game.id), eq(schema.pendingKills.resolved, false))),
    db
      .select()
      .from(schema.eliminations)
      .where(eq(schema.eliminations.gameId, game.id))
      .orderBy(schema.eliminations.orderIndex),
  ]);
  return { game, players, pendingKills, eliminations };
}

export async function getGameViewByCode(code: string): Promise<GameView | null> {
  const normalized = code.trim().toUpperCase();
  const db = getDb();
  const rows = await db
    .select()
    .from(schema.games)
    .where(eq(schema.games.code, normalized))
    .limit(1);
  const game = rows[0];
  if (!game) return null;
  return loadGameView(db, game);
}

export async function getGameViewByPlayer(playerId: string): Promise<GameView | null> {
  const db = getDb();
  const playerRows = await db
    .select({ gameId: schema.players.gameId })
    .from(schema.players)
    .where(eq(schema.players.id, playerId))
    .limit(1);
  if (playerRows.length === 0) return null;
  const gameRows = await db
    .select()
    .from(schema.games)
    .where(eq(schema.games.id, playerRows[0].gameId))
    .limit(1);
  const game = gameRows[0];
  if (!game) return null;
  return loadGameView(db, game);
}

export async function createGame(
  hostName: string,
  hostId: string,
  mode: GameMode = "standard",
  customObjects: string[] = [],
  customLocations: string[] = [],
): Promise<GameView> {
  const name = sanitizeName(hostName);
  if (name.length < 2) {
    throw new GameError("Name muss mindestens 2 Zeichen lang sein.");
  }
  const objects = customObjects.length > 0 ? customObjects : DEFAULT_OBJECTS;
  const locations = customLocations.length > 0 ? customLocations : DEFAULT_LOCATIONS;

  const db = getDb();
  const game = await insertGame(db, mode, objects, locations);
  await db.insert(schema.players).values({
    id: hostId,
    gameId: game.id,
    name,
    isHost: true,
  });
  return loadGameView(db, game);
}

async function insertGame(db: Db, mode: GameMode, objects: string[], locations: string[]): Promise<Game> {
  for (let attempt = 0; attempt < 10; attempt++) {
    const code = generateGameCode();
    try {
      const rows = await db
        .insert(schema.games)
        .values({
          code,
          mode,
          defaultObjects: objects,
          defaultLocations: locations,
        })
        .returning();
      if (rows[0]) return rows[0];
    } catch (err) {
      if (uniqueViolation(err)) continue;
      throw err;
    }
  }
  throw new GameError("Konnte keinen eindeutigen Spielcode generieren. Bitte erneut versuchen.", 500);
}

export async function joinGame(
  code: string,
  playerName: string,
  playerId: string,
): Promise<GameView> {
  const normalized = code.trim().toUpperCase();
  const name = sanitizeName(playerName);
  if (name.length < 2) {
    throw new GameError("Name muss mindestens 2 Zeichen lang sein.");
  }

  const db = getDb();
  const gameRows = await db
    .select()
    .from(schema.games)
    .where(eq(schema.games.code, normalized))
    .limit(1);
  const game = gameRows[0];
  if (!game) {
    throw new GameError("Spiel nicht gefunden. Bitte Code prüfen.", 404);
  }
  if (game.status !== "lobby") {
    throw new GameError("Diesem Spiel kann nicht mehr beigetreten werden.", 409);
  }
  const countRows = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(schema.players)
    .where(eq(schema.players.gameId, game.id));
  if ((countRows[0]?.count ?? 0) >= MAX_PLAYERS) {
    throw new GameError(`Spiel ist voll (maximal ${MAX_PLAYERS} Spieler).`, 409);
  }
  const nameRows = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(schema.players)
    .where(and(eq(schema.players.gameId, game.id), sql`lower(${schema.players.name}) = lower(${name})`));
  if ((nameRows[0]?.count ?? 0) > 0) {
    throw new GameError("Dieser Name ist im Spiel bereits vergeben.", 409);
  }
  await db.insert(schema.players).values({
    id: playerId,
    gameId: game.id,
    name,
    isHost: false,
  });
  return loadGameView(db, game);
}

export async function updateSettings(
  gameId: string,
  hostId: string,
  updates: {
    mode?: GameMode;
    defaultObjects?: string[];
    defaultLocations?: string[];
  },
): Promise<GameView> {
  const db = getDb();
  const hostRows = await db
    .select()
    .from(schema.players)
    .where(eq(schema.players.id, hostId))
    .limit(1);
  const host = hostRows[0];
  if (!host || host.gameId !== gameId || !host.isHost) {
    throw new GameError("Nur der Spielleiter kann die Einstellungen ändern.", 403);
  }
  const gameRows = await db
    .select()
    .from(schema.games)
    .where(eq(schema.games.id, gameId))
    .limit(1);
  const game = gameRows[0];
  if (!game) throw new GameError("Spiel nicht gefunden.", 404);
  if (game.status !== "lobby") {
    throw new GameError("Einstellungen können nur vor dem Start geändert werden.", 409);
  }
  const nextMode = updates.mode ?? game.mode;
  const nextObjects = updates.defaultObjects ?? game.defaultObjects;
  const nextLocations = updates.defaultLocations ?? game.defaultLocations;

  await db
    .update(schema.games)
    .set({
      mode: nextMode,
      defaultObjects: nextObjects,
      defaultLocations: nextLocations,
    })
    .where(eq(schema.games.id, gameId));
  return loadGameView(db, { ...game, mode: nextMode, defaultObjects: nextObjects, defaultLocations: nextLocations });
}

export async function startGame(gameId: string, hostId: string): Promise<GameView> {
  const db = getDb();
  const hostRows = await db
    .select()
    .from(schema.players)
    .where(eq(schema.players.id, hostId))
    .limit(1);
  const host = hostRows[0];
  if (!host || host.gameId !== gameId || !host.isHost) {
    throw new GameError("Nur der Spielleiter kann das Spiel starten.", 403);
  }
  const gameRows = await db
    .select()
    .from(schema.games)
    .where(eq(schema.games.id, gameId))
    .limit(1);
  const game = gameRows[0];
  if (!game) throw new GameError("Spiel nicht gefunden.", 404);
  if (game.status !== "lobby") {
    throw new GameError("Das Spiel läuft bereits oder ist beendet.", 409);
  }
  const playerRows = await db
    .select({ id: schema.players.id })
    .from(schema.players)
    .where(eq(schema.players.gameId, gameId))
    .orderBy(schema.players.joinedAt);
  if (playerRows.length < MIN_PLAYERS) {
    throw new GameError(`Mindestens ${MIN_PLAYERS} Spieler werden benötigt.`, 409);
  }
  const assignments = buildAssignments(
    playerRows.map((p) => p.id),
    game.mode,
    game.defaultObjects,
    game.defaultLocations,
  );

  await db.transaction(async (tx) => {
    await tx
      .update(schema.games)
      .set({ status: "active", startedAt: new Date() })
      .where(eq(schema.games.id, gameId));
    for (const a of assignments) {
      await tx
        .update(schema.players)
        .set({
          currentTargetId: a.targetId,
          currentObject: a.object,
          currentLocation: a.location,
          isAlive: true,
          eliminationCount: 0,
        })
        .where(eq(schema.players.id, a.playerId));
    }
    await tx.delete(schema.pendingKills).where(eq(schema.pendingKills.gameId, gameId));
    await tx.delete(schema.eliminations).where(eq(schema.eliminations.gameId, gameId));
  });
  return getGameViewByCode(game.code) as Promise<GameView>;
}

export async function confirmKillAsKiller(gameId: string, killerId: string): Promise<GameView> {
  const db = getDb();
  const playerRows = await db
    .select()
    .from(schema.players)
    .where(eq(schema.players.id, killerId))
    .limit(1);
  const player = playerRows[0];
  if (!player || player.gameId !== gameId) {
    throw new GameError("Spieler nicht gefunden.", 404);
  }
  if (!player.isAlive) {
    throw new GameError("Ausgeschiedene Spieler können keine Aktion ausführen.", 403);
  }
  if (!player.currentTargetId) {
    throw new GameError("Du hast aktuell kein Ziel.", 409);
  }
  const gameRows = await db
    .select({ id: schema.games.id, status: schema.games.status, code: schema.games.code })
    .from(schema.games)
    .where(eq(schema.games.id, gameId))
    .limit(1);
  const game = gameRows[0];
  if (!game) throw new GameError("Spiel nicht gefunden.", 404);
  if (game.status !== "active") {
    throw new GameError("Das Spiel ist nicht aktiv.", 409);
  }

  const victimId = player.currentTargetId;
  await db.transaction(async (tx) => {
    const updated = await tx
      .insert(schema.pendingKills)
      .values({
        gameId,
        killerId,
        victimId,
        killerConfirmed: true,
      })
      .onConflictDoUpdate({
        target: [schema.pendingKills.gameId, schema.pendingKills.killerId, schema.pendingKills.victimId],
        targetWhere: sql`resolved = false`,
        set: { killerConfirmed: true },
      })
      .returning();
    const pk = updated[0];
    if (pk.killerConfirmed && pk.victimConfirmed) {
      await processElimination(tx, gameId, killerId, victimId, pk.id);
    }
  });
  return getGameViewByCode(game.code) as Promise<GameView>;
}

export async function confirmKillAsVictim(gameId: string, victimId: string): Promise<GameView> {
  const db = getDb();
  const playerRows = await db
    .select()
    .from(schema.players)
    .where(eq(schema.players.id, victimId))
    .limit(1);
  const player = playerRows[0];
  if (!player || player.gameId !== gameId) {
    throw new GameError("Spieler nicht gefunden.", 404);
  }
  if (!player.isAlive) {
    throw new GameError("Du bist bereits ausgeschieden.", 409);
  }
  const gameRows = await db
    .select({ id: schema.games.id, status: schema.games.status, code: schema.games.code })
    .from(schema.games)
    .where(eq(schema.games.id, gameId))
    .limit(1);
  const game = gameRows[0];
  if (!game) throw new GameError("Spiel nicht gefunden.", 404);
  if (game.status !== "active") {
    throw new GameError("Das Spiel ist nicht aktiv.", 409);
  }
  const killerRows = await db
    .select({ id: schema.players.id })
    .from(schema.players)
    .where(and(eq(schema.players.gameId, gameId), eq(schema.players.currentTargetId, victimId)))
    .limit(1);
  if (killerRows.length === 0) {
    throw new GameError("Aktuell jagt dich niemand. Bitte warte einen Moment.", 409);
  }
  const killerId = killerRows[0].id;
  await db.transaction(async (tx) => {
    const updated = await tx
      .insert(schema.pendingKills)
      .values({
        gameId,
        killerId,
        victimId,
        victimConfirmed: true,
      })
      .onConflictDoUpdate({
        target: [schema.pendingKills.gameId, schema.pendingKills.killerId, schema.pendingKills.victimId],
        targetWhere: sql`resolved = false`,
        set: { victimConfirmed: true },
      })
      .returning();
    const pk = updated[0];
    if (pk.killerConfirmed && pk.victimConfirmed) {
      await processElimination(tx, gameId, killerId, victimId, pk.id);
    }
  });
  return getGameViewByCode(game.code) as Promise<GameView>;
}

async function processElimination(
  tx: DbTransaction,
  gameId: string,
  killerId: string,
  victimId: string,
  pendingKillId: string,
): Promise<void> {
  const claimRows = await tx
    .update(schema.pendingKills)
    .set({ resolved: true, resolvedAt: new Date() })
    .where(and(eq(schema.pendingKills.id, pendingKillId), eq(schema.pendingKills.resolved, false)))
    .returning({ id: schema.pendingKills.id });
  if (claimRows.length === 0) {
    return;
  }
  const victimInfo = await tx
    .select({
      currentTargetId: schema.players.currentTargetId,
      currentObject: schema.players.currentObject,
      currentLocation: schema.players.currentLocation,
      name: schema.players.name,
    })
    .from(schema.players)
    .where(eq(schema.players.id, victimId))
    .limit(1);
  const victim = victimInfo[0];
  const killerInfo = await tx
    .select({
      currentObject: schema.players.currentObject,
      currentLocation: schema.players.currentLocation,
      name: schema.players.name,
    })
    .from(schema.players)
    .where(eq(schema.players.id, killerId))
    .limit(1);
  const killer = killerInfo[0];
  const newTargetId = victim?.currentTargetId ?? null;

  await tx
    .update(schema.players)
    .set({
      isAlive: false,
      currentTargetId: null,
      currentObject: null,
      currentLocation: null,
    })
    .where(eq(schema.players.id, victimId));
  await tx
    .update(schema.players)
    .set({
      currentTargetId: newTargetId,
      eliminationCount: sql`${schema.players.eliminationCount} + 1`,
    })
    .where(eq(schema.players.id, killerId));
  const orderRows = await tx
    .select({ next: sql<number>`coalesce(max(${schema.eliminations.orderIndex}), 0) + 1` })
    .from(schema.eliminations)
    .where(eq(schema.eliminations.gameId, gameId));
  const orderIndex = orderRows[0]?.next ?? 1;
  await tx.insert(schema.eliminations).values({
    gameId,
    killerId,
    victimId,
    object: killer?.currentObject ?? null,
    location: killer?.currentLocation ?? null,
    orderIndex,
  });
  const aliveRows = await tx
    .select({ count: sql<number>`count(*)::int` })
    .from(schema.players)
    .where(and(eq(schema.players.gameId, gameId), eq(schema.players.isAlive, true)));
  const aliveCount = aliveRows[0]?.count ?? 0;
  if (aliveCount <= 1) {
    const winnerRows = await tx
      .select({ id: schema.players.id })
      .from(schema.players)
      .where(and(eq(schema.players.gameId, gameId), eq(schema.players.isAlive, true)))
      .orderBy(schema.players.joinedAt)
      .limit(1);
    const winnerId = winnerRows[0]?.id ?? killerId;
    await tx
      .update(schema.games)
      .set({ status: "finished", finishedAt: new Date(), winnerPlayerId: winnerId })
      .where(eq(schema.games.id, gameId));
  }
}

export async function restartGame(gameId: string, hostId: string): Promise<GameView> {
  const db = getDb();
  const hostRows = await db
    .select()
    .from(schema.players)
    .where(eq(schema.players.id, hostId))
    .limit(1);
  const host = hostRows[0];
  if (!host || host.gameId !== gameId || !host.isHost) {
    throw new GameError("Nur der Spielleiter kann eine neue Runde starten.", 403);
  }
  const gameRows = await db
    .select({ id: schema.games.id, status: schema.games.status })
    .from(schema.games)
    .where(eq(schema.games.id, gameId))
    .limit(1);
  const game = gameRows[0];
  if (!game) throw new GameError("Spiel nicht gefunden.", 404);
  if (game.status !== "finished") {
    throw new GameError("Eine neue Runde kann erst nach dem Spielende gestartet werden.", 409);
  }
  await db.transaction(async (tx) => {
    await tx
      .update(schema.games)
      .set({ status: "lobby", startedAt: null, finishedAt: null, winnerPlayerId: null })
      .where(eq(schema.games.id, gameId));
    await tx
      .update(schema.players)
      .set({
        currentTargetId: null,
        currentObject: null,
        currentLocation: null,
        isAlive: true,
        eliminationCount: 0,
      })
      .where(eq(schema.players.gameId, gameId));
    await tx.delete(schema.pendingKills).where(eq(schema.pendingKills.gameId, gameId));
    await tx.delete(schema.eliminations).where(eq(schema.eliminations.gameId, gameId));
  });
  return startGame(gameId, hostId);
}

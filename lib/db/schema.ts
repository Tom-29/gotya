import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

export const games = pgTable(
  "games",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    code: text("code").notNull().unique(),
    status: text("status").notNull().$type<"lobby" | "active" | "finished">().default("lobby"),
    mode: text("mode")
      .notNull()
      .$type<"standard" | "object" | "location" | "combination">()
      .default("standard"),
    defaultObjects: jsonb("default_objects").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
    defaultLocations: jsonb("default_locations").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
    winnerPlayerId: uuid("winner_player_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    startedAt: timestamp("started_at", { withTimezone: true }),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
  },
);

export const players = pgTable(
  "players",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    gameId: uuid("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    isHost: boolean("is_host").notNull().default(false),
    isAlive: boolean("is_alive").notNull().default(true),
    eliminationCount: integer("elimination_count").notNull().default(0),
    currentTargetId: uuid("current_target_id").references((): AnyPgColumn => players.id, {
      onDelete: "set null",
    }),
    currentObject: text("current_object"),
    currentLocation: text("current_location"),
    joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("players_game_id_idx").on(t.gameId)],
);

export const pendingKills = pgTable(
  "pending_kills",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    gameId: uuid("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    killerId: uuid("killer_id")
      .notNull()
      .references(() => players.id, { onDelete: "cascade" }),
    victimId: uuid("victim_id")
      .notNull()
      .references(() => players.id, { onDelete: "cascade" }),
    killerConfirmed: boolean("killer_confirmed").notNull().default(false),
    victimConfirmed: boolean("victim_confirmed").notNull().default(false),
    resolved: boolean("resolved").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  },
  (t) => [
    index("pending_kills_game_idx").on(t.gameId),
    uniqueIndex("pending_kills_active_pair")
      .on(t.gameId, t.killerId, t.victimId)
      .where(sql`resolved = false`),
  ],
);

export const eliminations = pgTable(
  "eliminations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    gameId: uuid("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    killerId: uuid("killer_id")
      .notNull()
      .references(() => players.id, { onDelete: "cascade" }),
    victimId: uuid("victim_id")
      .notNull()
      .references(() => players.id, { onDelete: "cascade" }),
    object: text("object"),
    location: text("location"),
    orderIndex: integer("order_index").notNull(),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("eliminations_game_idx").on(t.gameId, t.orderIndex)],
);

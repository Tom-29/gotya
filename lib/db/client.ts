import "server-only";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import * as schema from "./schema";

declare global {
  var __gotyaSql: ReturnType<typeof postgres> | undefined;
  var __gotyaDrizzle: ReturnType<typeof drizzle<typeof schema>> | undefined;
}

function getSql() {
  if (!process.env.DATABASE_URL) {
    throw new Error(
      "DATABASE_URL is not configured. Copy env.example to .env.local and start Postgres via `pnpm db:up`.",
    );
  }
  if (!globalThis.__gotyaSql) {
    globalThis.__gotyaSql = postgres(process.env.DATABASE_URL, {
      max: 5,
      idle_timeout: 20,
      connect_timeout: 10,
    });
  }
  return globalThis.__gotyaSql;
}

export function getDb() {
  if (!globalThis.__gotyaDrizzle) {
    globalThis.__gotyaDrizzle = drizzle(getSql(), { schema });
  }
  return globalThis.__gotyaDrizzle;
}

export const db = new Proxy({} as ReturnType<typeof drizzle<typeof schema>>, {
  get(_target, prop) {
    const real = getDb();
    const value = Reflect.get(real, prop, real);
    return typeof value === "function" ? value.bind(real) : value;
  },
});

export { schema };
export type Db = ReturnType<typeof getDb>;
export type DbTransaction = Parameters<Parameters<Db["transaction"]>[0]>[0];

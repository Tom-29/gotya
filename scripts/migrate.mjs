import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import postgres from "postgres";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error(
    "DATABASE_URL ist nicht gesetzt. Lege .env.local an (siehe env.example) oder exportiere die Variable.",
  );
  process.exit(1);
}

const MIGRATIONS_FOLDER = resolve(dirname(fileURLToPath(import.meta.url)), "..", "drizzle");
const MAX_ATTEMPTS = 30;
const RETRY_DELAY_MS = 1000;

async function connectWithRetry(url) {
  let lastError;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const client = postgres(url, { max: 1, connect_timeout: 5 });
    try {
      await client`select 1`;
      return client;
    } catch (err) {
      lastError = err;
      await client.end({ timeout: 1 }).catch(() => {});
      if (attempt < MAX_ATTEMPTS) {
        process.stdout.write(`.`);
        await new Promise((r) => setTimeout(r, RETRY_DELAY_MS));
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error("DB nicht erreichbar");
}

const client = await connectWithRetry(databaseUrl);
const db = drizzle(client);

console.log(`Verbunden. Wende Migrationen aus ${MIGRATIONS_FOLDER} an …`);

try {
  await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
  console.log("✓ Migrationen erfolgreich angewendet.");
} catch (err) {
  const cause = err && typeof err === "object" && "cause" in err ? err.cause : undefined;
  const code =
    (cause && typeof cause === "object" && "code" in cause && cause.code) ||
    (err && typeof err === "object" && "code" in err && err.code) ||
    undefined;
  const message =
    (cause && typeof cause === "object" && "message" in cause && cause.message) ||
    (err instanceof Error ? err.message : String(err));
  console.error("\n✗ Migration fehlgeschlagen:", message);
  if (code === "42P07") {
    console.error(
      "\n  Die Tabelle existiert bereits. Das passiert, wenn die DB noch das\n" +
        "  alte Schema aus dem vorherigen Setup hat.\n\n" +
        "  Lösung: pnpm db:reset  (löscht das Volume + legt die DB sauber neu an)\n" +
        "          pnpm db:migrate\n",
    );
  } else {
    console.error("\n  Siehe Fehlermeldung oben.\n");
  }
  process.exitCode = 1;
} finally {
  await client.end({ timeout: 5 });
}

# GotYa – Mörderlis Webapplikation

GotYa ist eine Webapplikation zur Verwaltung eines Assassin-/Mörderlis-Spiels. Der Spielleiter erstellt ein Spiel, Spieler treten mit einem 6-stelligen Code bei, und das System verwaltet den Zielkreis, Eliminierungen (mit gegenseitiger Bestätigung), Objekt-/Ort-Modi sowie den Gewinner.

## Features

- **Spiel erstellen & beitreten** über einen 6-stelligen Code
- **Warteraum** mit Spielerliste, Spielcode und Einstellungen
- **Spielmodi**: Standard, Objekt, Ort, Kombination
- **Eigene Listen** für Objekte und Orte (optional)
- **Geschlossener Zielkreis**, automatisch generiert
- **Bestätigungssystem**: Mörder und Opfer bestätigen eine Eliminierung
- **Rangliste, Statistiken, Gewinner** am Spielende
- **Neue Runde** mit den gleichen Spielern
- **PostgreSQL** als Datenspeicher, **Docker Compose** für die lokale Entwicklung

## Tech Stack

- [Next.js 16](https://nextjs.org) (App Router, Turbopack, Server Actions)
- [React 19](https://react.dev)
- [Drizzle ORM](https://orm.drizzle.team/) + [postgres.js](https://github.com/porsager/postgres) gegen [PostgreSQL 16](https://www.postgresql.org/)
- [Tailwind CSS 4](https://tailwindcss.com/)
- [pnpm](https://pnpm.io/) als Package Manager

## Lokales Ausführen

### Voraussetzungen

- **Node.js** ≥ 20.9
- **pnpm** (`npm install -g pnpm`)
- **Docker** (mit `docker compose`)

### Schritte

1. **Repository klonen & Dependencies installieren**

   ```bash
   pnpm install
   ```

2. **Umgebungsdatei anlegen**

   ```bash
   cp env.example .env.local
   ```

   `.env.local` enthält die `DATABASE_URL` (Standard: `postgres://gotya:gotya@localhost:5432/gotya`).

3. **PostgreSQL via Docker starten**

   ```bash
   pnpm db:up
   ```

   Der Container `gotya-db` lauscht auf `localhost:5432`.

   Nützliche Befehle:

   ```bash
   pnpm db:logs      # Logs des Containers
   pnpm db:down      # Container stoppen
   pnpm db:reset     # Container löschen (Daten weg!) und neu starten
   pnpm db:generate  # SQL-Migrationen aus dem Drizzle-Schema erzeugen (./drizzle)
   pnpm db:push      # Schema direkt synchronisieren (Dev-Iteration, generiert keine Files)
   pnpm db:migrate   # Migrationen aus ./drizzle auf die DB anwenden
   pnpm db:setup     # Container starten UND Migrationen anwenden
   ```

   **Wenn `pnpm db:migrate` mit "relation already exists" fehlschlägt**, hat die DB noch das alte Schema. Einmalig resetten:

   ```bash
   pnpm db:reset && pnpm db:migrate
   ```

4. **Entwicklungsserver starten**

   ```bash
   pnpm dev
   ```

   Die App läuft anschliessend auf [http://localhost:3000](http://localhost:3000).

### Production Build

```bash
pnpm build
pnpm start
```

## Projektstruktur

```
app/
  actions/        Server Actions (createGame, joinGame, kill-Bestätigungen, etc.)
  components/     Client-Komponenten (Formulare, Views, Polling)
  game/[code]/    Spiel-Seite (Lobby, Spiel, Spielende)
  layout.tsx      Root Layout
  page.tsx        Landing Page
  globals.css     Globale Styles
lib/
  db.ts                 Re-Export des Drizzle-Clients
  db/client.ts          postgres-js + Drizzle Wrapper
  db/schema.ts          Drizzle Tabellen-Definitionen (Games, Players, …)
  game.ts               Domain-Logik (Kreis-Generierung, Eliminierungen)
  game-types.ts         Konstanten (Defaults, Min/Max Spieler)
  session.ts            Cookie-basierte Spieler-Session
drizzle/                Generierte SQL-Migrationen + Meta
drizzle.config.ts       Drizzle-Kit Konfiguration
docker-compose.yml
env.example
```

## Schema-Änderungen

Das Datenbankschema wird zentral in `lib/db/schema.ts` (Drizzle) definiert. Nach Änderungen:

```bash
pnpm db:generate         # erzeugt ./drizzle/0001_*.sql
pnpm db:migrate          # wendet sie an
```

`pnpm db:reset` löscht das Volume und startet komplett neu – nötig, falls die bestehende DB noch das alte Schema (ohne `__drizzle_migrations`-Tabelle) hat.

## Spielablauf

1. **Spielleiter** öffnet die Startseite, wählt „Spiel erstellen", gibt seinen Namen ein und erstellt ein Spiel.
2. **Spieler** öffnen die Startseite, wählen „Spiel beitreten", geben den Code und ihren Namen ein.
3. Im **Warteraum** konfiguriert der Spielleiter den Modus (Standard / Objekt / Ort / Kombination) sowie optional eigene Listen und startet das Spiel ab 3 Spielern.
4. Nach dem **Spielstart** sieht jeder Spieler sein **Opfer** (und ggf. Objekt/Ort).
5. Eine Eliminierung wird **doppelt bestätigt**: Mörder „Ich habe getötet" und Opfer „Ich wurde getötet". Erst dann wird die Eliminierung verarbeitet und der Zielkreis aktualisiert.
6. Sobald nur noch ein Spieler übrig ist, wird der **Gewinner** angezeigt.
7. Der Spielleiter kann anschliessend eine **neue Runde** starten.

## Lizenz

Privates Projekt.

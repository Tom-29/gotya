import Link from "next/link";
import { CreateGameForm } from "./components/CreateGameForm";
import { JoinGameForm } from "./components/JoinGameForm";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col">
      <header className="border-b border-zinc-200 bg-white/80 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/80">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-2 text-lg font-semibold">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-red-900 text-base font-black text-white shadow-sm">
              G
            </span>
            GotYa
          </Link>
          <span className="text-xs uppercase tracking-widest text-zinc-500">Mörderlis</span>
        </div>
      </header>

      <section className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-10 px-6 py-12">
        <div className="space-y-3 text-center">
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            Bereit für die Jagd?
          </h1>
          <p className="mx-auto max-w-xl text-zinc-600 dark:text-zinc-400">
            Erstelle ein neues Spiel als Spielleiter oder tritt mit einem Code
            bei. Das System verwaltet den Zielkreis, die Eliminierungen und den
            Gewinner automatisch.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="text-xl font-semibold">Spiel erstellen</h2>
            <p className="mt-1 text-sm text-zinc-500">
              Du bist Spielleiter und legst die Regeln fest.
            </p>
            <div className="mt-4">
              <CreateGameForm />
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="text-xl font-semibold">Spiel beitreten</h2>
            <p className="mt-1 text-sm text-zinc-500">
              Du hast einen Code von deinem Spielleiter erhalten.
            </p>
            <div className="mt-4">
              <JoinGameForm />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-dashed border-zinc-300 p-6 text-sm text-zinc-600 dark:border-zinc-700 dark:text-zinc-400">
          <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
            So funktioniert&apos;s
          </h3>
          <ol className="mt-3 list-decimal space-y-1 pl-5">
            <li>Spielleiter erstellt ein Spiel und teilt den 6-stelligen Code.</li>
            <li>Alle Spieler treten bei und sehen den Warteraum.</li>
            <li>Spielleiter wählt Modus &amp; Listen und startet das Spiel.</li>
            <li>Eliminierungen werden von Mörder und Opfer gegenseitig bestätigt.</li>
            <li>Der letzte verbleibende Spieler gewinnt.</li>
          </ol>
        </div>
      </section>
    </main>
  );
}

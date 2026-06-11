import Link from "next/link";

export default function NotFound() {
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
        </div>
      </header>
      <section className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center gap-4 px-6 py-16 text-center">
        <p className="text-sm font-semibold uppercase tracking-widest text-zinc-500">
          404
        </p>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Nichts gefunden.
        </h1>
        <p className="max-w-md text-zinc-600 dark:text-zinc-400">
          Dieses Spiel existiert nicht oder du bist kein Teil davon. Bitte prüfe
          den Code oder erstelle ein neues Spiel.
        </p>
        <Link
          href="/"
          className="mt-2 inline-flex items-center justify-center gap-2 rounded-md bg-red-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-red-800"
        >
          Zur Startseite
        </Link>
      </section>
    </main>
  );
}

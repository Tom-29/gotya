import { notFound, redirect } from "next/navigation";
import { getGameViewByCode, getGameViewByPlayer } from "@/lib/game";
import { getPlayerId, setPlayerId } from "@/lib/session";
import { GameView } from "./GameView";

type Params = Promise<{ code: string }>;

export default async function GamePage({ params }: { params: Params }) {
  const { code } = await params;
  const normalized = code.trim().toUpperCase();

  const playerId = await getPlayerId();
  let view = playerId ? await getGameViewByPlayer(playerId) : null;
  if (!view || view.game.code !== normalized) {
    view = await getGameViewByCode(normalized);
  }
  if (!view) {
    notFound();
  }

  if (playerId) {
    const isMember = view.players.some((p) => p.id === playerId);
    if (!isMember) {
      notFound();
    }
    const stored = await getPlayerId();
    if (stored !== playerId) {
      await setPlayerId(playerId);
    }
  } else {
    redirect(`/?join=${normalized}`);
  }

  return <GameView view={view} playerId={playerId!} />;
}

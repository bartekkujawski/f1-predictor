import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSignedInPlayer } from "../../../auth/signed-in-player";
import { LocalTime } from "../../../calendar/local-time";
import { SessionStatusBadge } from "../../../calendar/session-status-badge";
import { getCurrentPlayerPredictions } from "../../../prediction/current-prediction";
import type { RoundPredictions, RoundSession } from "../../../prediction/prediction";
import { PredictionInShort } from "../../../prediction/prediction-in-short";
import { Card } from "../../../ui/card";

// Where the Member stands in the Session: their Session Score once there is one, else their
// Prediction in short. Predicting and the results are on the Session page.
const MemberStanding = ({ session, round }: { session: RoundSession; round: RoundPredictions }) => {
  if (session.score) {
    return (
      <p className="tabular-nums">
        {session.score.points} points, {session.score.exactHits} {session.score.exactHits === 1 ? "Exact Hit" : "Exact Hits"}
      </p>
    );
  }
  if (session.prediction) {
    return <PredictionInShort prediction={session.prediction} regularDrivers={round.regularDrivers} />;
  }
  return <p className="text-text-muted">No Prediction</p>;
};

// One Round: a card per Session, however many the Round has, each leading to its Session page.
export default async function RoundPage({ params }: PageProps<"/rounds/[number]">) {
  const roundNumber = Number((await params).number);
  if (!Number.isInteger(roundNumber)) {
    notFound();
  }
  const player = await getSignedInPlayer();
  if (!player) {
    redirect("/");
  }
  const outcome = await getCurrentPlayerPredictions(player.id, roundNumber);
  if (outcome.status === "not-a-member") {
    // The home page asks the Player to join first.
    redirect("/");
  }
  if (outcome.status === "no-such-round") {
    notFound();
  }
  const { round } = outcome;

  return (
    <main className="space-y-4">
      <Link href="/rounds" className="text-sm text-text-muted">
        Calendar
      </Link>
      <h1 className="text-2xl font-bold">
        Round {round.number}: {round.name}
      </h1>
      <ul className="space-y-3">
        {round.sessions.map((session) => (
          <li key={session.kind}>
            <Link href={`/rounds/${round.number}/${session.kind}`} className="block">
              <Card className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-semibold">{session.kind}</h2>
                  <SessionStatusBadge session={session} />
                </div>
                <p className="text-sm text-text-muted">
                  {session.status.state === "open" ? "Locks" : "Locked"} <LocalTime iso={session.locksAt.toISOString()} />
                </p>
                <MemberStanding session={session} round={round} />
              </Card>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}

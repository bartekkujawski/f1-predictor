import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSignedInPlayer } from "../../../auth/signed-in-player";
import { LocalTime } from "../../../calendar/local-time";
import { SessionStatusBadge } from "../../../calendar/session-status-badge";
import { getCurrentPlayerPredictions } from "../../../prediction/current-prediction";
import type { RoundSession } from "../../../prediction/prediction";
import { PredictionInShort } from "../../../prediction/prediction-in-short";
import { SessionScoreView } from "../../../prediction/session-score-view";
import type { RegularDriver } from "../../../results-source/results-source";
import { Card } from "../../../ui/card";

const NoPrediction = () => <p className="text-text-muted">No Prediction</p>;

// How the Member did in the Session: their Session Score once there is one, else their Prediction
// in short. A Member who did not predict is told so, also next to their 0 points, so the 0 is not a
// mystery. Predicting and the results are on the Session page.
const OwnSessionSummary = ({ session, regularDrivers }: { session: RoundSession; regularDrivers: RegularDriver[] }) => {
  if (session.score) {
    return (
      <>
        {!session.prediction && <NoPrediction />}
        <SessionScoreView score={session.score} />
      </>
    );
  }
  if (session.prediction) {
    return <PredictionInShort prediction={session.prediction} regularDrivers={regularDrivers} />;
  }
  return <NoPrediction />;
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
                <OwnSessionSummary session={session} regularDrivers={round.regularDrivers} />
              </Card>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}

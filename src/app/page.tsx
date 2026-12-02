import Link from "next/link";
import { SignInWithGoogle } from "../auth/sign-in-with-google";
import { getSignedInPlayer } from "../auth/signed-in-player";
import { SessionStatusBadge } from "../calendar/session-status-badge";
import { getCurrentHome } from "../home/current-home";
import type { Home, HomeRound, LatestScoredSession } from "../home/home";
import { JoinForm } from "../league/join-form";
import { Card } from "../ui/card";

const NextOpenRound = ({ round }: { round: HomeRound | null }) => (
  <section className="space-y-3">
    <h2 className="text-lg font-semibold">Next open Round</h2>
    {round === null ? (
      <Card>
        <p className="text-text-muted">No open Round is left this Season.</p>
      </Card>
    ) : (
      <Card className="space-y-3">
        <h3 className="font-semibold">
          <Link href={`/rounds/${round.number}`}>
            Round {round.number}: {round.name}
          </Link>
        </h3>
        <ul className="space-y-2">
          {round.sessions.map((session) => (
            <li key={session.kind}>
              <Link
                href={`/rounds/${round.number}/${session.kind}`}
                className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-md border border-border p-3"
              >
                <span className="font-semibold">{session.kind}</span>
                <SessionStatusBadge session={session} />
                <span className="text-sm text-text-muted">
                  {session.hasPrediction ? "Prediction saved" : "No Prediction yet"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    )}
  </section>
);

const LatestScored = ({ session }: { session: LatestScoredSession | null }) => (
  <section className="space-y-3">
    <h2 className="text-lg font-semibold">Latest Scored Session</h2>
    <Card className="space-y-2">
      {session === null ? (
        <p className="text-text-muted">No Session has been scored yet.</p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold">
              <Link href={`/rounds/${session.round.number}/${session.kind}`}>
                Round {session.round.number}: {session.round.name} · {session.kind}
              </Link>
            </h3>
            <SessionStatusBadge session={session} />
          </div>
          <p className="tabular-nums">
            You scored <strong>{session.score.points}</strong> points with {session.score.exactHits} Exact Hits
          </p>
        </>
      )}
    </Card>
  </section>
);

const ShortSeasonTable = ({ table }: { table: Home["seasonTable"] }) => (
  <section className="space-y-3">
    <h2 className="text-lg font-semibold">
      <Link href="/season-table">Season Table</Link>
    </h2>
    <table className="w-full overflow-hidden rounded-lg bg-surface">
      <thead className="text-left text-sm text-text-muted">
        <tr>
          <th scope="col" className="p-3">
            Position
          </th>
          <th scope="col" className="p-3">
            Member
          </th>
          <th scope="col" className="p-3 text-right">
            Points
          </th>
        </tr>
      </thead>
      <tbody>
        {/* Nicknames need not be unique, and the table never reorders, so the index is the key. */}
        {table.map(({ position, nickname, totalPoints, isViewer }, index) => (
          <tr key={index} className="border-t border-border tabular-nums">
            <td className="p-3">{position}</td>
            <td className="p-3">
              {nickname}
              {isViewer && <span className="text-text-muted"> (you)</span>}
            </td>
            <td className="p-3 text-right font-semibold">{totalPoints}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </section>
);

// What a Member should do now: the next open Round to predict, how they did lately, where they stand.
export default async function HomePage() {
  const player = await getSignedInPlayer();

  if (!player) {
    return (
      <main className="space-y-4">
        <h1 className="text-3xl font-bold">F1 Predictor</h1>
        <p className="text-text-muted">Predict the Top 10 of every F1 Session with your League.</p>
        <SignInWithGoogle returnTo="/" />
      </main>
    );
  }

  const outcome = await getCurrentHome(player.id);

  return (
    <main className="space-y-6">
      <h1 className="text-2xl font-bold">Home</h1>
      {outcome.status === "found" ? (
        <>
          <NextOpenRound round={outcome.home.nextOpenRound} />
          <LatestScored session={outcome.home.latestScoredSession} />
          <ShortSeasonTable table={outcome.home.seasonTable} />
        </>
      ) : (
        <Card className="space-y-3">
          <h2 className="text-lg font-semibold">Join the League first</h2>
          <p className="text-text-muted">Open the invite link you received, or type its Join Code here.</p>
          <JoinForm />
        </Card>
      )}
    </main>
  );
}

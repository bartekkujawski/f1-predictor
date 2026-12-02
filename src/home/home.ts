import { and, eq } from "drizzle-orm";
import { type Calendar, listCalendar } from "../calendar/list-calendar";
import { orderScoredAgainst, type SessionKind, type SessionStatus } from "../calendar/session";
import type { Clock } from "../clock/clock";
import type { Database } from "../db/database";
import { prediction, round, session } from "../db/schema";
import { getSeasonTable, type NamedSeasonTableRow } from "../league/season-table";
import { getPlayerPredictions } from "../prediction/prediction";
import { scoreSession, type SessionScore, toTop10 } from "../scoring/session-score";

export type HomeDependencies = { db: Database; clock: Clock };

// A Session of the next open Round, with whether the Member has saved a Prediction for it, but not
// the Prediction itself: Home only reminds them, the Session page shows it.
export type HomeSession = { kind: SessionKind; locksAt: Date; status: SessionStatus; hasPrediction: boolean };

export type HomeRound = { number: number; name: string; sessions: HomeSession[] };

// The Scored Session that came last, with the Member's Session Score: computed on every read, never
// stored (ADR-0007). A Member without a Prediction for it scores 0.
export type LatestScoredSession = {
  round: { number: number; name: string };
  kind: SessionKind;
  locksAt: Date;
  status: SessionStatus;
  score: SessionScore;
};

export type Home = {
  // The first Round with a Session still open, or null once every Session of the Season has locked.
  nextOpenRound: HomeRound | null;
  // Null until the first Session of the Season is scored.
  latestScoredSession: LatestScoredSession | null;
  // The first 3 rows of the Season Table, plus the Member's own row at its true position when they
  // are not among them.
  seasonTable: NamedSeasonTableRow[];
};

export type HomeOutcome = { status: "not-a-member" } | { status: "found"; home: Home };

// The Member's own view of one Round. The caller has already checked that they are a Member and
// that the Round exists, so any other outcome is a bug.
const findHomeRound = async (dependencies: HomeDependencies, playerId: string, roundNumber: number): Promise<HomeRound> => {
  const outcome = await getPlayerPredictions(dependencies, playerId, roundNumber);
  if (outcome.status !== "found") {
    throw new Error(`Expected Round ${roundNumber} for Member ${playerId}, got ${outcome.status}.`);
  }
  const { number, name, sessions } = outcome.round;
  return {
    number,
    name,
    sessions: sessions.map(({ kind, locksAt, status, prediction }) => ({
      kind,
      locksAt,
      status,
      hasPrediction: prediction !== null,
    })),
  };
};

// The Calendar lists Rounds and their Sessions in order, so the last scored one is the latest. A
// Cancelled Session is not a Scored Session: it has no Top 10.
const findLatestScored = (calendar: Calendar) =>
  calendar.rounds
    .flatMap((calendarRound) => calendarRound.sessions.map((calendarSession) => ({ round: calendarRound, ...calendarSession })))
    .findLast((calendarSession) => calendarSession.status.state === "scored");

// Only the Member's own Prediction is loaded: Home shows nobody else's.
const scoreOwnPrediction = async (
  db: Database,
  season: number,
  playerId: string,
  roundNumber: number,
  kind: SessionKind,
): Promise<SessionScore> => {
  const [found] = await db
    .select({
      officialClassification: session.officialClassification,
      startingGrid: session.startingGrid,
      picks: prediction.picks,
    })
    .from(session)
    .innerJoin(round, eq(session.roundId, round.id))
    .leftJoin(prediction, and(eq(prediction.sessionId, session.id), eq(prediction.playerId, playerId)))
    .where(and(eq(round.season, season), eq(round.number, roundNumber), eq(session.kind, kind)));
  const order = found && orderScoredAgainst(kind, found);
  // The Calendar has just listed this Session as scored, so it has an order to score against.
  if (!order) {
    throw new Error(`Expected Round ${roundNumber} ${kind} to be scored.`);
  }
  return scoreSession(kind, toTop10(order), found.picks);
};

const SHORT_TABLE_ROWS = 3;

// Cut by row count, not by position, so the table stays short even when many Members share a
// position, as everyone does before the first Session is scored. Rows keep their true positions.
const shortenSeasonTable = (table: NamedSeasonTableRow[]): NamedSeasonTableRow[] => {
  const top = table.slice(0, SHORT_TABLE_ROWS);
  const own = table.find((row) => row.isViewer);
  return own && !top.includes(own) ? [...top, own] : top;
};

const findShortSeasonTable = async (dependencies: HomeDependencies, playerId: string) => {
  const outcome = await getSeasonTable(dependencies, playerId);
  // The caller has already checked that the Player is a Member.
  if (outcome.status !== "found") {
    throw new Error(`Expected a Season Table for Member ${playerId}, got ${outcome.status}.`);
  }
  return shortenSeasonTable(outcome.table);
};

// What a Member should do now: the next open Round to predict, how they did in the latest Scored
// Session, and where they stand in the Season Table. Built from the use-cases behind the Calendar,
// the Round page and the Season Table, so Home applies the same rules. Only for Members.
export const getHome = async (dependencies: HomeDependencies, playerId: string): Promise<HomeOutcome> => {
  const calendarOutcome = await listCalendar(dependencies, playerId);
  if (calendarOutcome.status === "not-a-member") {
    return { status: "not-a-member" };
  }
  const { calendar } = calendarOutcome;
  const latestScored = findLatestScored(calendar);

  return {
    status: "found",
    home: {
      nextOpenRound:
        calendar.nextOpenRound === null ? null : await findHomeRound(dependencies, playerId, calendar.nextOpenRound),
      latestScoredSession: latestScored
        ? {
            round: { number: latestScored.round.number, name: latestScored.round.name },
            kind: latestScored.kind,
            locksAt: latestScored.locksAt,
            status: latestScored.status,
            score: await scoreOwnPrediction(
              dependencies.db,
              calendar.season,
              playerId,
              latestScored.round.number,
              latestScored.kind,
            ),
          }
        : null,
      seasonTable: await findShortSeasonTable(dependencies, playerId),
    },
  };
};

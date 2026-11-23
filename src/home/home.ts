import { listCalendar } from "../calendar/list-calendar";
import type { SessionKind, SessionStatus } from "../calendar/session";
import type { Clock } from "../clock/clock";
import type { Database } from "../db/database";
import { getPlayerPredictions } from "../prediction/prediction";

export type HomeDependencies = { db: Database; clock: Clock };

// A Session of the next open Round, with whether the Member has saved a Prediction for it, but not
// the Prediction itself: Home only reminds them, the Session page shows it.
export type HomeSession = { kind: SessionKind; locksAt: Date; status: SessionStatus; hasPrediction: boolean };

export type HomeRound = { number: number; name: string; sessions: HomeSession[] };

export type Home = {
  // The first Round with a Session still open, or null once every Session of the Season has locked.
  nextOpenRound: HomeRound | null;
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

// What a Member should do now: the next open Round to predict, how they did in the latest Scored
// Session, and where they stand in the Season Table. Built from the use-cases behind the Calendar,
// the Round page and the Season Table, so Home applies the same rules. Only for Members.
export const getHome = async (dependencies: HomeDependencies, playerId: string): Promise<HomeOutcome> => {
  const calendarOutcome = await listCalendar(dependencies, playerId);
  if (calendarOutcome.status === "not-a-member") {
    return { status: "not-a-member" };
  }
  const { calendar } = calendarOutcome;

  return {
    status: "found",
    home: {
      nextOpenRound:
        calendar.nextOpenRound === null ? null : await findHomeRound(dependencies, playerId, calendar.nextOpenRound),
    },
  };
};

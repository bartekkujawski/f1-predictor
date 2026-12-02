import { describe, expect, it } from "vitest";
import { fixedClock } from "../clock/clock";
import type { Database } from "../db/database";
import { player } from "../db/schema";
import { createTestDatabase } from "../db/test-database";
import { createLeague, joinLeague } from "../league/league";
import { savePrediction } from "../prediction/prediction";
import { refresh } from "../refresh/refresh";
import { createFakeResultsSource } from "../results-source/fake-results-source";
import type { RaceResults, RegularDriver, ScheduledRound } from "../results-source/results-source";
import { getHome, type HomeOutcome } from "./home";

const bahrain: ScheduledRound = {
  season: 2026,
  number: 1,
  name: "Bahrain Grand Prix",
  qualifyingStartsAt: new Date("2026-03-07T15:00:00Z"),
  raceStartsAt: new Date("2026-03-08T15:00:00Z"),
};

const saudiArabia: ScheduledRound = {
  season: 2026,
  number: 2,
  name: "Saudi Arabian Grand Prix",
  qualifyingStartsAt: new Date("2026-03-21T17:00:00Z"),
  raceStartsAt: new Date("2026-03-22T17:00:00Z"),
};

const schedule = [bahrain, saudiArabia];

const driverIds = [
  "norris", "piastri", "max_verstappen", "russell", "leclerc", "hamilton",
  "antonelli", "albon", "sainz", "alonso", "stroll", "gasly",
];
const regularDrivers: RegularDriver[] = driverIds.map((driverId) => ({ driverId, code: driverId, name: driverId }));

// Both Rounds finish in this order, from the same grid.
const results: RaceResults = { officialClassification: driverIds, startingGrid: driverIds };
const topTen = driverIds.slice(0, 10);
// Each Pick 1–8 is two places off the Top 10 (5 + 10 points), and Picks 9–10 are outside it.
const otherTopTen = driverIds.slice(2, 12);

const appAdmin = { id: "player-admin", name: "Bartek", email: "admin@example.com", nickname: "Bartek" };
const ania = { id: "player-ania", name: "Anna Nowak", email: "ania@example.com", nickname: "Ania" };
const celina = { id: "player-celina", name: "Celina Wrona", email: "celina@example.com", nickname: "Celina" };
const darek = { id: "player-darek", name: "Darek Sowa", email: "darek@example.com", nickname: "Darek" };
const emil = { id: "player-emil", name: "Emil Kos", email: "emil@example.com", nickname: "Emil" };
const outsider = { id: "player-ola", name: "Ola Lis", email: "ola@example.com", nickname: "Ola" };

const BEFORE_LOCK: Record<number, string> = { 1: "2026-03-01T12:00:00Z", 2: "2026-03-15T12:00:00Z" };
const AFTER_ROUND_1_RACE = "2026-03-08T18:00:00Z";

const at = (iso: string) => fixedClock(new Date(iso));

const refreshAt = (db: Database, iso: string, raceResults: Record<number, RaceResults> = {}) =>
  refresh(
    {
      db,
      resultsSource: createFakeResultsSource({ 2026: { schedule, regularDrivers, raceResults } }),
      clock: at(iso),
      appAdminEmails: [appAdmin.email],
    },
    appAdmin.id,
  );

// The calendar and Regular Drivers synced, with the App Admin and Ania Members of the League.
const syncedDatabase = async () => {
  const db = await createTestDatabase();
  await db.insert(player).values([appAdmin, ania, celina, darek, emil, outsider]);
  const created = await createLeague({ db, appAdminEmails: [appAdmin.email] }, appAdmin.id, "Friends League");
  if (created.status !== "created") {
    throw new Error(`Expected the League to be created, got ${created.status}.`);
  }
  const { joinCode } = created.league;
  await joinLeague({ db }, ania.id, joinCode);
  await refreshAt(db, "2026-01-01T00:00:00Z");
  return { db, joinCode };
};

const predict = (db: Database, playerId: string, round: number, kind: "Qualifying" | "Race", picks: string[]) =>
  savePrediction({ db, clock: at(BEFORE_LOCK[round]) }, playerId, { round, kind, picks });

describe("getHome", () => {
  it("shows the next open Round, each Session saying whether the Member has saved a Prediction", async () => {
    const { db } = await syncedDatabase();
    await predict(db, ania.id, 1, "Race", topTen);

    const outcome = await getHome({ db, clock: at(BEFORE_LOCK[1]) }, ania.id);

    expect(outcome.status === "found" && outcome.home.nextOpenRound).toEqual({
      number: 1,
      name: "Bahrain Grand Prix",
      sessions: [
        { kind: "Qualifying", locksAt: bahrain.qualifyingStartsAt, status: { state: "open" }, hasPrediction: false },
        { kind: "Race", locksAt: bahrain.qualifyingStartsAt, status: { state: "open" }, hasPrediction: true },
      ],
    });
  });

  it("skips a Round whose Sessions have all locked", async () => {
    const { db } = await syncedDatabase();

    const outcome = await getHome({ db, clock: at("2026-03-07T16:00:00Z") }, ania.id);

    expect(outcome.status === "found" && outcome.home.nextOpenRound?.name).toBe("Saudi Arabian Grand Prix");
  });

  it("shows no open Round once every Session of the Season has locked", async () => {
    const { db } = await syncedDatabase();

    const outcome = await getHome({ db, clock: at("2026-03-22T20:00:00Z") }, ania.id);

    expect(outcome.status === "found" && outcome.home.nextOpenRound).toBeNull();
  });

  it("shows the latest Scored Session with the Member's Session Score", async () => {
    const { db } = await syncedDatabase();
    await predict(db, ania.id, 1, "Qualifying", topTen);
    await predict(db, ania.id, 1, "Race", topTen);
    await refreshAt(db, AFTER_ROUND_1_RACE, { 1: results });

    const outcome = await getHome({ db, clock: at(AFTER_ROUND_1_RACE) }, ania.id);

    // Both Sessions of Round 1 are scored; the Race came last. A Perfect Top 10 in a Race: ten
    // Exact Hits of 25 points, plus 50, times 3. Provisional until Round 2 starts.
    expect(outcome.status === "found" && outcome.home.latestScoredSession).toEqual({
      round: { number: 1, name: "Bahrain Grand Prix" },
      kind: "Race",
      locksAt: bahrain.qualifyingStartsAt,
      status: { state: "scored", provisional: true },
      score: { points: 900, exactHits: 10 },
    });
  });

  it("scores a Member without a Prediction for the latest Scored Session 0", async () => {
    const { db } = await syncedDatabase();
    await refreshAt(db, AFTER_ROUND_1_RACE, { 1: results });

    const outcome = await getHome({ db, clock: at(AFTER_ROUND_1_RACE) }, ania.id);

    expect(outcome.status === "found" && outcome.home.latestScoredSession?.score).toEqual({ points: 0, exactHits: 0 });
  });

  it("shows no Scored Session before any results are published", async () => {
    const { db } = await syncedDatabase();

    // Round 1 has been raced, but its results are not in the source yet.
    const outcome = await getHome({ db, clock: at(AFTER_ROUND_1_RACE) }, ania.id);

    expect(outcome.status === "found" && outcome.home.latestScoredSession).toBeNull();
  });

  // Bartek 900, Celina 600, Darek 360 and Emil 240 points; Ania has not predicted.
  const fiveMembersScored = async () => {
    const { db, joinCode } = await syncedDatabase();
    for (const joining of [celina, darek, emil]) {
      await joinLeague({ db }, joining.id, joinCode);
    }
    await predict(db, appAdmin.id, 1, "Race", topTen);
    await predict(db, celina.id, 1, "Qualifying", topTen);
    await predict(db, darek.id, 1, "Race", otherTopTen);
    await predict(db, emil.id, 1, "Qualifying", otherTopTen);
    return db;
  };

  it("adds the Member's own row at its true position when they are outside the top 3", async () => {
    const db = await fiveMembersScored();
    await refreshAt(db, AFTER_ROUND_1_RACE, { 1: results });

    const outcome = await getHome({ db, clock: at(AFTER_ROUND_1_RACE) }, ania.id);

    expect(outcome.status === "found" && outcome.home.seasonTable).toEqual([
      { position: 1, nickname: "Bartek", totalPoints: 900, exactHits: 10, isViewer: false },
      { position: 2, nickname: "Celina", totalPoints: 600, exactHits: 10, isViewer: false },
      { position: 3, nickname: "Darek", totalPoints: 360, exactHits: 0, isViewer: false },
      { position: 5, nickname: "Ania", totalPoints: 0, exactHits: 0, isViewer: true },
    ]);
  });

  it("shows the top 3 rows with the Member's own row once when they are in it", async () => {
    const db = await fiveMembersScored();
    await refreshAt(db, AFTER_ROUND_1_RACE, { 1: results });

    const outcome = await getHome({ db, clock: at(AFTER_ROUND_1_RACE) }, celina.id);

    expect(outcome.status === "found" && outcome.home.seasonTable).toEqual([
      { position: 1, nickname: "Bartek", totalPoints: 900, exactHits: 10, isViewer: false },
      { position: 2, nickname: "Celina", totalPoints: 600, exactHits: 10, isViewer: true },
      { position: 3, nickname: "Darek", totalPoints: 360, exactHits: 0, isViewer: false },
    ]);
  });

  it("cuts a shared position at 3 rows, adding the Member's own row when the cut drops it", async () => {
    const db = await fiveMembersScored();
    // Ania predicts the Race like Darek, so they share third place; Ania comes first by nickname.
    await predict(db, ania.id, 1, "Race", otherTopTen);
    await refreshAt(db, AFTER_ROUND_1_RACE, { 1: results });

    const forBartek = await getHome({ db, clock: at(AFTER_ROUND_1_RACE) }, appAdmin.id);
    const forDarek = await getHome({ db, clock: at(AFTER_ROUND_1_RACE) }, darek.id);

    const rows = (outcome: HomeOutcome) =>
      outcome.status === "found" && outcome.home.seasonTable.map(({ position, nickname }) => [position, nickname]);
    expect(rows(forBartek)).toEqual([
      [1, "Bartek"],
      [2, "Celina"],
      [3, "Ania"],
    ]);
    expect(rows(forDarek)).toEqual([
      [1, "Bartek"],
      [2, "Celina"],
      [3, "Ania"],
      [3, "Darek"],
    ]);
  });

  it("keeps the table short before anything is scored, when every Member shares first place", async () => {
    const { db, joinCode } = await syncedDatabase();
    for (const joining of [celina, darek, emil]) {
      await joinLeague({ db }, joining.id, joinCode);
    }

    const outcome = await getHome({ db, clock: at(BEFORE_LOCK[1]) }, emil.id);

    expect(outcome.status === "found" && outcome.home.seasonTable.map(({ position, nickname }) => [position, nickname])).toEqual([
      [1, "Ania"],
      [1, "Bartek"],
      [1, "Celina"],
      [1, "Emil"],
    ]);
  });

  it("gives a Player who is not a Member nothing", async () => {
    const { db } = await syncedDatabase();

    const outcome = await getHome({ db, clock: at(BEFORE_LOCK[1]) }, outsider.id);

    expect(outcome).toEqual({ status: "not-a-member" });
  });
});

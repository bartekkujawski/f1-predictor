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
import { getHome } from "./home";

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

const topTen = driverIds.slice(0, 10);

const appAdmin = { id: "player-admin", name: "Bartek", email: "admin@example.com", nickname: "Bartek" };
const ania = { id: "player-ania", name: "Anna Nowak", email: "ania@example.com", nickname: "Ania" };
const outsider = { id: "player-ola", name: "Ola Lis", email: "ola@example.com", nickname: "Ola" };

const BEFORE_LOCK: Record<number, string> = { 1: "2026-03-01T12:00:00Z", 2: "2026-03-15T12:00:00Z" };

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
  await db.insert(player).values([appAdmin, ania, outsider]);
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

  it("gives a Player who is not a Member nothing", async () => {
    const { db } = await syncedDatabase();

    const outcome = await getHome({ db, clock: at(BEFORE_LOCK[1]) }, outsider.id);

    expect(outcome).toEqual({ status: "not-a-member" });
  });
});

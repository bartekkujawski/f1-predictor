import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getSignedInPlayer } from "../../../auth/signed-in-player";
import type { SessionKind, SessionStatus } from "../../../calendar/session";
import { getCurrentPlayerPredictions } from "../../../prediction/current-prediction";
import type { RoundSession } from "../../../prediction/prediction";
import type { RegularDriver } from "../../../results-source/results-source";
import RoundPage from "./page";

// The page reads the session and the Round through these modules, which need a real request and
// database. Here the test decides what they answer.
vi.mock("next/navigation", () => ({
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
  redirect: vi.fn(() => {
    throw new Error("NEXT_REDIRECT");
  }),
}));
vi.mock("../../../auth/signed-in-player", () => ({ getSignedInPlayer: vi.fn() }));
vi.mock("../../../prediction/current-prediction", () => ({ getCurrentPlayerPredictions: vi.fn() }));

const ania = { id: "player-ania", nickname: "Anna Nowak" };

const renderRoundPage = async (): Promise<string> =>
  renderToStaticMarkup(
    await RoundPage({ params: Promise.resolve({ number: "1" }), searchParams: Promise.resolve({}) }),
  );

// The page's text without its markup, as a reader sees it.
const textOf = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

const regularDrivers: RegularDriver[] = Array.from({ length: 10 }, (_, index) => ({
  driverId: `driver-${index + 1}`,
  code: `D${String(index + 1).padStart(2, "0")}`,
  name: `Driver ${index + 1}`,
}));
const topTen = regularDrivers.map(({ driverId }) => driverId);

const LOCKS_AT = new Date("2026-03-07T05:00:00Z");

// Round 1 with the given Sessions.
const roundWithSessions = (sessions: RoundSession[]) => {
  vi.mocked(getCurrentPlayerPredictions).mockResolvedValue({
    status: "found",
    round: { number: 1, name: "Australian Grand Prix", sessions, regularDrivers },
  });
};

// Round 1 with only the given Session, which Ania has not predicted.
const roundWith = (kind: SessionKind, status: SessionStatus) =>
  roundWithSessions([{ kind, locksAt: LOCKS_AT, status, prediction: null, score: null }]);

describe("RoundPage", () => {
  beforeEach(() => {
    vi.mocked(getSignedInPlayer).mockResolvedValue(ania);
  });

  it.each([
    { status: { state: "open" }, kind: "Race", badge: "Open" },
    { status: { state: "locked" }, kind: "Race", badge: "Locked · waiting for results" },
    { status: { state: "locked" }, kind: "Qualifying", badge: "Locked · waiting for the Starting Grid" },
    { status: { state: "scored", provisional: true }, kind: "Race", badge: "Scored · provisional" },
    { status: { state: "cancelled" }, kind: "Race", badge: "Cancelled" },
  ] as const)("shows a $kind with status $status.state as \"$badge\"", async ({ status, kind, badge }) => {
    roundWith(kind, status);

    expect(textOf(await renderRoundPage())).toContain(badge);
  });

  it("shows a Session scored in a Final Round as scored, without \"provisional\"", async () => {
    roundWith("Race", { state: "scored", provisional: false });

    const text = textOf(await renderRoundPage());

    expect(text).toContain("Scored");
    expect(text).not.toContain("provisional");
  });

  it("shows one card per Session, each leading to its Session page, and no Prediction form", async () => {
    roundWithSessions([
      { kind: "Qualifying", locksAt: LOCKS_AT, status: { state: "open" }, prediction: null, score: null },
      { kind: "Race", locksAt: LOCKS_AT, status: { state: "open" }, prediction: topTen, score: null },
    ]);

    const html = await renderRoundPage();

    expect(html).toContain('href="/rounds/1/Qualifying"');
    expect(html).toContain('href="/rounds/1/Race"');
    expect(html).not.toContain("<form");
  });

  it("shows a Round with a single Session as a single card", async () => {
    roundWith("Race", { state: "open" });

    const html = await renderRoundPage();

    expect(html.match(/href="\/rounds\/1\/[^"]+"/g)).toEqual(['href="/rounds/1/Race"']);
  });

  it("shows the Member's Prediction in short, as driver codes in order", async () => {
    roundWithSessions([{ kind: "Race", locksAt: LOCKS_AT, status: { state: "open" }, prediction: topTen, score: null }]);

    expect(textOf(await renderRoundPage())).toContain("D01 D02 D03 D04 D05 D06 D07 D08 D09 D10");
  });

  it.each([{ state: "open" }, { state: "locked" }] as const)(
    "says \"No Prediction\" on a $state Session the Member has not predicted",
    async (status) => {
      roundWith("Race", status);

      expect(textOf(await renderRoundPage())).toContain("No Prediction");
    },
  );

  it("shows the Member's Session Score once the Session is scored, instead of the Prediction", async () => {
    roundWithSessions([
      {
        kind: "Race",
        locksAt: LOCKS_AT,
        status: { state: "scored", provisional: true },
        prediction: topTen,
        score: { points: 120, exactHits: 2 },
      },
    ]);

    const text = textOf(await renderRoundPage());

    expect(text).toContain("120 points, 2 Exact Hits");
    expect(text).not.toContain("D01 D02");
  });

  it.each([{ state: "scored", provisional: false }, { state: "cancelled" }] as const)(
    "says a $state Session the Member did not predict has no Prediction, with its 0 points",
    async (status) => {
      roundWithSessions([
        { kind: "Race", locksAt: LOCKS_AT, status, prediction: null, score: { points: 0, exactHits: 0 } },
      ]);

      const text = textOf(await renderRoundPage());

      expect(text).toContain("No Prediction");
      expect(text).toContain("0 points, 0 Exact Hits");
    },
  );
});

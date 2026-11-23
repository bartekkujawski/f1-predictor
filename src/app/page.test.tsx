import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getSignedInPlayer } from "../auth/signed-in-player";
import { getCurrentHome } from "../home/current-home";
import type { Home } from "../home/home";
import HomePage from "./page";

// The page reads the session and Home through these modules, which need a real request and
// database. Here the test decides what they answer.
vi.mock("../auth/signed-in-player", () => ({ getSignedInPlayer: vi.fn() }));
vi.mock("../auth/actions", () => ({ signInWithGoogle: vi.fn() }));
vi.mock("../home/current-home", () => ({ getCurrentHome: vi.fn() }));
vi.mock("../league/actions", () => ({ joinFromForm: vi.fn() }));

const ania = { id: "player-ania", nickname: "Anna Nowak" };

const locksAt = new Date("2026-03-21T17:00:00Z");

const home: Home = {
  nextOpenRound: {
    number: 2,
    name: "Saudi Arabian Grand Prix",
    sessions: [
      { kind: "Qualifying", locksAt, status: { state: "open" }, hasPrediction: true },
      { kind: "Race", locksAt, status: { state: "open" }, hasPrediction: false },
    ],
  },
  latestScoredSession: {
    round: { number: 1, name: "Bahrain Grand Prix" },
    kind: "Race",
    locksAt: new Date("2026-03-07T15:00:00Z"),
    status: { state: "scored", provisional: true },
    score: { points: 360, exactHits: 2 },
  },
  seasonTable: [
    { position: 1, nickname: "Bartek", totalPoints: 900, exactHits: 10, isViewer: false },
    { position: 2, nickname: "Celina", totalPoints: 600, exactHits: 10, isViewer: false },
    { position: 3, nickname: "Darek", totalPoints: 400, exactHits: 3, isViewer: false },
    { position: 5, nickname: "Ania", totalPoints: 360, exactHits: 2, isViewer: true },
  ],
};

const renderHomePage = async (): Promise<string> => renderToStaticMarkup(await HomePage());

// The markup without tags, so an assertion reads like the text on the screen.
const textOf = (html: string): string => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

describe("HomePage", () => {
  beforeEach(() => {
    vi.mocked(getCurrentHome).mockResolvedValue({ status: "found", home });
  });

  it("renders the app name as the main heading", async () => {
    vi.mocked(getSignedInPlayer).mockResolvedValue(null);

    expect(await renderHomePage()).toMatch(/<h1[^>]*>F1 Predictor<\/h1>/);
  });

  it("offers sign-in with Google when nobody is signed in, and nothing of Home", async () => {
    vi.mocked(getSignedInPlayer).mockResolvedValue(null);

    const html = await renderHomePage();

    expect(html).toContain("Sign in with Google");
    expect(html).not.toContain("Saudi Arabian Grand Prix");
  });

  it("shows the next open Round, each Session leading to its Session page with whether a Prediction is saved", async () => {
    vi.mocked(getSignedInPlayer).mockResolvedValue(ania);

    const html = await renderHomePage();

    expect(textOf(html)).toContain("Round 2: Saudi Arabian Grand Prix");
    expect(html).toContain('href="/rounds/2/Qualifying"');
    expect(html).toContain('href="/rounds/2/Race"');
    expect(textOf(html)).toMatch(/Qualifying .*Prediction saved.* Race .*No Prediction yet/);
  });

  it("says so when no open Round is left in the Season", async () => {
    vi.mocked(getSignedInPlayer).mockResolvedValue(ania);
    vi.mocked(getCurrentHome).mockResolvedValue({ status: "found", home: { ...home, nextOpenRound: null } });

    expect(textOf(await renderHomePage())).toContain("No open Round is left this Season.");
  });

  it("shows the latest Scored Session with the Member's Session Score", async () => {
    vi.mocked(getSignedInPlayer).mockResolvedValue(ania);

    const text = textOf(await renderHomePage());

    expect(text).toContain("Round 1: Bahrain Grand Prix · Race");
    expect(text).toContain("Scored · provisional");
    expect(text).toContain("You scored 360 points with 2 Exact Hits");
  });

  it("says so when no Session has been scored yet", async () => {
    vi.mocked(getSignedInPlayer).mockResolvedValue(ania);
    vi.mocked(getCurrentHome).mockResolvedValue({ status: "found", home: { ...home, latestScoredSession: null } });

    expect(textOf(await renderHomePage())).toContain("No Session has been scored yet.");
  });

  it("shows the short Season Table with the Member's own row marked in text, linking to the full table", async () => {
    vi.mocked(getSignedInPlayer).mockResolvedValue(ania);

    const html = await renderHomePage();

    expect(textOf(html)).toMatch(/1 Bartek 900 .*2 Celina 600 .*3 Darek 400 .*5 Ania \(you\) 360/);
    expect(html).toContain('href="/season-table"');
  });

  it("asks a Player who is not a Member to join first, instead of showing Home", async () => {
    vi.mocked(getSignedInPlayer).mockResolvedValue(ania);
    vi.mocked(getCurrentHome).mockResolvedValue({ status: "not-a-member" });

    const html = await renderHomePage();

    expect(html).toContain("Join the League first");
    expect(html).toContain('name="joinCode"');
    expect(html).not.toContain("Saudi Arabian Grand Prix");
  });
});

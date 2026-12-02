// PROTOTYPE (issue #38), throwaway: a 22-driver grid with made-up Team colours, so the driver grid is
// judged at its real density. The real Team colour map lands with spec #32 step 6.
import type { Driver } from "./picker-state";

export const TEAM_COLOURS: Record<string, string> = {
  red_bull: "#3671c6",
  ferrari: "#e8002d",
  mclaren: "#ff8000",
  mercedes: "#27f4d2",
  aston_martin: "#229971",
  alpine: "#ff87bc",
  haas: "#b6babd",
  rb: "#6692ff",
  williams: "#64c4ff",
  audi: "#52e252",
  cadillac: "#c0a062",
};

const d = (driverId: string, code: string, name: string, team: string): Driver => ({ driverId, code, name, team });

export const REGULAR_DRIVERS: Driver[] = [
  d("max_verstappen", "VER", "Max Verstappen", "red_bull"),
  d("hadjar", "HAD", "Isack Hadjar", "red_bull"),
  d("leclerc", "LEC", "Charles Leclerc", "ferrari"),
  d("hamilton", "HAM", "Lewis Hamilton", "ferrari"),
  d("norris", "NOR", "Lando Norris", "mclaren"),
  d("piastri", "PIA", "Oscar Piastri", "mclaren"),
  d("russell", "RUS", "George Russell", "mercedes"),
  d("antonelli", "ANT", "Kimi Antonelli", "mercedes"),
  d("alonso", "ALO", "Fernando Alonso", "aston_martin"),
  d("stroll", "STR", "Lance Stroll", "aston_martin"),
  d("gasly", "GAS", "Pierre Gasly", "alpine"),
  d("colapinto", "COL", "Franco Colapinto", "alpine"),
  d("ocon", "OCO", "Esteban Ocon", "haas"),
  d("bearman", "BEA", "Oliver Bearman", "haas"),
  d("lawson", "LAW", "Liam Lawson", "rb"),
  d("arvid_lindblad", "LIN", "Arvid Lindblad", "rb"),
  d("albon", "ALB", "Alexander Albon", "williams"),
  d("sainz", "SAI", "Carlos Sainz", "williams"),
  d("hulkenberg", "HUL", "Nico Hülkenberg", "audi"),
  d("bortoleto", "BOR", "Gabriel Bortoleto", "audi"),
  d("perez", "PER", "Sergio Pérez", "cadillac"),
  d("bottas", "BOT", "Valtteri Bottas", "cadillac"),
];

// The Member's saved Race Prediction (full, as the use-case only saves ten Picks).
export const SAVED_RACE = [
  "norris", "piastri", "max_verstappen", "russell", "leclerc",
  "hamilton", "antonelli", "alonso", "albon", "hadjar",
];

// The Member's Qualifying Prediction. "doohan" is no longer a Regular Driver, so Copy from
// Qualifying drops him and closes the gap: P10 ends up empty.
export const SAVED_QUALIFYING = [
  "max_verstappen", "norris", "leclerc", "piastri", "doohan",
  "russell", "hamilton", "sainz", "antonelli", "gasly",
];

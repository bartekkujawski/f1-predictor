import { systemClock } from "../clock/clock";
import { db } from "../db/database";
import { getHome, type HomeOutcome } from "./home";

export const getCurrentHome = (playerId: string): Promise<HomeOutcome> => getHome({ db, clock: systemClock }, playerId);

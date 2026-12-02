import type { RegularDriver } from "../results-source/results-source";
import type { Prediction } from "../scoring/session-score";

// A Prediction on one line: its Picks in order, each Regular Driver by code.
export const PredictionInShort = ({ prediction, regularDrivers }: { prediction: Prediction; regularDrivers: RegularDriver[] }) => {
  const codeOf = new Map(regularDrivers.map((driver) => [driver.driverId, driver.code]));
  return (
    <ol className="flex flex-wrap gap-x-2 font-semibold tabular-nums">
      {prediction.map((driverId) => (
        <li key={driverId}>{codeOf.get(driverId) ?? driverId}</li>
      ))}
    </ol>
  );
};

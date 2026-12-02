"use client";

import { useActionState, useState } from "react";
import { Button } from "../ui/button";
import { savePredictionFromForm } from "./actions";
import type { SessionKind } from "../calendar/session";
import type { RegularDriver } from "../results-source/results-source";
import type { Prediction } from "../scoring/session-score";

const POSITIONS = Array.from({ length: 10 }, (_, index) => index + 1);

// The Top 10 of one open Session, starting from the Member's saved Prediction. The selects are
// controlled, so a refused save keeps what the Member chose instead of resetting the form.
export const PredictionForm = ({
  round,
  kind,
  saved,
  regularDrivers,
}: {
  round: number;
  kind: SessionKind;
  saved: Prediction | null;
  regularDrivers: RegularDriver[];
}) => {
  const [report, formAction, isPending] = useActionState(savePredictionFromForm, null);
  const [picks, setPicks] = useState<string[]>(() => POSITIONS.map((position) => saved?.[position - 1] ?? ""));

  const choose = (index: number, driverId: string) =>
    setPicks((current) => current.map((pick, other) => (other === index ? driverId : pick)));

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="round" value={round} />
      <input type="hidden" name="kind" value={kind} />
      <ol className="space-y-2">
        {POSITIONS.map((position, index) => (
          <li key={position}>
            <label className="flex items-center gap-3">
              <span className="w-8 tabular-nums">P{position}</span>
              <select className="flex-1" name="pick" value={picks[index]} onChange={(event) => choose(index, event.target.value)}>
                <option value="">Choose a driver</option>
                {regularDrivers.map((driver) => (
                  // A driver already picked at another position cannot be picked again.
                  <option
                    key={driver.driverId}
                    value={driver.driverId}
                    disabled={picks.includes(driver.driverId) && picks[index] !== driver.driverId}
                  >
                    {driver.name} ({driver.code})
                  </option>
                ))}
              </select>
            </label>
          </li>
        ))}
      </ol>
      <Button type="submit" variant="primary" disabled={isPending}>
        {isPending ? "Saving…" : `Save ${kind} Prediction`}
      </Button>
      {report && <p role="status">{report.message}</p>}
    </form>
  );
};

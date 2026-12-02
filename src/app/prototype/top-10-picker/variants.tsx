"use client";

// PROTOTYPE (issue #38), throwaway: three tap-to-pick Top 10 pickers over the same state, for trying
// on a phone. No tests, no server action: Save only shows what the form would submit.

import { useReducer, useState, type Dispatch } from "react";
import { Button } from "../../../ui/button";
import { REGULAR_DRIVERS, SAVED_QUALIFYING, TEAM_COLOURS } from "./fake-data";
import type { VariantKey } from "./variant-names";
import { pickerReducer, type Driver, type PickerAction, type PickerState } from "./picker-state";

const byId = new Map(REGULAR_DRIVERS.map((driver) => [driver.driverId, driver]));
const REGULAR_IDS = REGULAR_DRIVERS.map((driver) => driver.driverId);

type Logged = { state: PickerState; last: PickerAction | null };
const loggedReducer = (logged: Logged, action: PickerAction): Logged => ({
  state: pickerReducer(logged.state, action),
  last: action,
});

const usePicker = (saved: (string | null)[]) => {
  const [logged, dispatch] = useReducer(loggedReducer, {
    state: { slots: [...saved], selected: null },
    last: null,
  });
  return { state: logged.state, last: logged.last, dispatch };
};

type PickerProps = { state: PickerState; dispatch: Dispatch<PickerAction> };

const TeamStripe = ({ driver }: { driver: Driver | undefined }) => (
  <span
    aria-hidden
    className="h-6 w-1 shrink-0 rounded-full"
    style={{ background: driver ? (TEAM_COLOURS[driver.team] ?? "#6b7280") : "transparent" }}
  />
);

// ── A: tap a driver, it fills the first empty slot ───────────────────────────────────────────────
// Slots on top, a 22-code grid below. Tap a filled slot to select it, then a driver to replace it or
// another slot to swap. Tap a picked driver in the grid to take them out.
const VariantA = ({ state, dispatch }: PickerProps) => {
  const tapSlot = (slot: number) => {
    if (state.selected === slot) dispatch({ type: "select", slot: null });
    else if (state.selected !== null) dispatch({ type: "swap", a: state.selected, b: slot });
    else dispatch({ type: "select", slot });
  };
  const tapDriver = (driverId: string) => {
    const at = state.slots.indexOf(driverId);
    if (at !== -1 && state.selected === null) dispatch({ type: "clear", slot: at });
    else dispatch({ type: "place", driverId });
  };

  return (
    <div className="space-y-4">
      <ol className="space-y-1">
        {state.slots.map((driverId, slot) => {
          const driver = driverId ? byId.get(driverId) : undefined;
          const isSelected = state.selected === slot;
          return (
            <li key={slot} className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => tapSlot(slot)}
                aria-pressed={isSelected}
                className={`flex min-h-11 flex-1 items-center gap-3 rounded-md border px-3 text-left ${
                  isSelected ? "border-accent bg-surface-raised" : "border-border bg-surface"
                }`}
              >
                <span className="w-7 text-sm text-text-muted tabular-nums">P{slot + 1}</span>
                <TeamStripe driver={driver} />
                <span className={driver ? "font-semibold" : "text-text-muted"}>
                  {driver ? driver.name : isSelected ? "Tap a driver…" : "—"}
                </span>
              </button>
              {driver && (
                <button
                  type="button"
                  onClick={() => dispatch({ type: "clear", slot })}
                  aria-label={`Clear P${slot + 1}`}
                  className="min-h-11 min-w-11 rounded-md border border-border text-text-muted"
                >
                  ✕
                </button>
              )}
            </li>
          );
        })}
      </ol>
      <div className="grid grid-cols-6 gap-1.5">
        {REGULAR_DRIVERS.map((driver) => {
          const at = state.slots.indexOf(driver.driverId);
          return (
            <button
              key={driver.driverId}
              type="button"
              onClick={() => tapDriver(driver.driverId)}
              aria-label={`${driver.name}${at === -1 ? "" : `, P${at + 1}`}`}
              className={`relative flex min-h-11 flex-col items-center justify-center rounded-md border-b-4 bg-surface-raised text-sm font-semibold ${
                at === -1 ? "" : "opacity-40"
              }`}
              style={{ borderBottomColor: TEAM_COLOURS[driver.team] }}
            >
              {driver.code}
              {at !== -1 && <span className="text-[10px] leading-none text-text-muted">P{at + 1}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
};

// ── B: tap a slot first, then the driver for it ──────────────────────────────────────────────────
// Slots as a two-column starting grid. Tapping a slot opens a sheet of drivers at the bottom; a pick
// fills the slot and moves on to the next empty one. With a slot open, tap another slot to swap.
const VariantB = ({ state, dispatch }: PickerProps) => {
  const tapSlot = (slot: number) => {
    if (state.selected === slot) dispatch({ type: "select", slot: null });
    else if (state.selected !== null && state.slots[slot] && state.slots[state.selected])
      dispatch({ type: "swap", a: state.selected, b: slot });
    else dispatch({ type: "select", slot });
  };

  return (
    <div className="space-y-4">
      <ol className="grid grid-cols-2 gap-x-3 gap-y-2">
        {state.slots.map((driverId, slot) => {
          const driver = driverId ? byId.get(driverId) : undefined;
          const isSelected = state.selected === slot;
          return (
            // Even positions sit half a box lower, like a real grid.
            <li key={slot} className={slot % 2 === 1 ? "translate-y-5" : ""}>
              <button
                type="button"
                onClick={() => tapSlot(slot)}
                aria-pressed={isSelected}
                className={`flex min-h-14 w-full flex-col justify-center rounded-md border-2 border-t-4 px-2 text-left ${
                  isSelected ? "border-accent bg-surface-raised" : "border-border bg-surface"
                }`}
                style={driver && !isSelected ? { borderTopColor: TEAM_COLOURS[driver.team] } : undefined}
              >
                <span className="text-xs text-text-muted tabular-nums">P{slot + 1}</span>
                <span className={driver ? "font-semibold" : "text-text-muted"}>{driver ? driver.code : "Empty"}</span>
              </button>
            </li>
          );
        })}
      </ol>
      {state.selected !== null && (
        <div className="fixed inset-x-0 bottom-0 z-40 max-h-[60vh] overflow-y-auto rounded-t-2xl border-t border-border bg-surface-raised p-4 pb-20 shadow-2xl">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-semibold">Driver for P{state.selected + 1}</h3>
            <div className="flex gap-2">
              {state.slots[state.selected] && (
                <Button type="button" onClick={() => dispatch({ type: "clear", slot: state.selected! })}>
                  Clear
                </Button>
              )}
              <Button type="button" onClick={() => dispatch({ type: "select", slot: null })}>
                Done
              </Button>
            </div>
          </div>
          <ul className="divide-y divide-border">
            {REGULAR_DRIVERS.map((driver) => {
              const at = state.slots.indexOf(driver.driverId);
              return (
                <li key={driver.driverId}>
                  <button
                    type="button"
                    onClick={() => dispatch({ type: "place", driverId: driver.driverId })}
                    className="flex min-h-11 w-full items-center gap-3 text-left"
                  >
                    <TeamStripe driver={driver} />
                    <span className="w-10 font-semibold">{driver.code}</span>
                    <span className="flex-1">{driver.name}</span>
                    {at !== -1 && <span className="text-sm text-text-muted">P{at + 1} (swap)</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
};

// ── C: a list of slots with ↑↓, no driver grid ───────────────────────────────────────────────────
// Ten rows with full names and up/down/clear, and the drivers not picked yet as a plain list below:
// tapping one appends them. No selected-slot state at all.
const VariantC = ({ state, dispatch }: PickerProps) => {
  const remaining = REGULAR_DRIVERS.filter((driver) => !state.slots.includes(driver.driverId));
  const isFull = !state.slots.includes(null);

  return (
    <div className="space-y-4">
      <ol className="divide-y divide-border rounded-lg border border-border bg-surface">
        {state.slots.map((driverId, slot) => {
          const driver = driverId ? byId.get(driverId) : undefined;
          return (
            <li key={slot} className="flex min-h-12 items-center gap-2 px-2">
              <span className="w-7 text-sm text-text-muted tabular-nums">P{slot + 1}</span>
              <TeamStripe driver={driver} />
              <span className={`flex-1 truncate ${driver ? "" : "text-text-muted"}`}>{driver?.name ?? "—"}</span>
              <button
                type="button"
                disabled={slot === 0}
                onClick={() => dispatch({ type: "move", slot, direction: "up" })}
                aria-label={`Move P${slot + 1} up`}
                className="min-h-11 min-w-11 rounded-md text-lg disabled:opacity-20"
              >
                ↑
              </button>
              <button
                type="button"
                disabled={slot === 9}
                onClick={() => dispatch({ type: "move", slot, direction: "down" })}
                aria-label={`Move P${slot + 1} down`}
                className="min-h-11 min-w-11 rounded-md text-lg disabled:opacity-20"
              >
                ↓
              </button>
              <button
                type="button"
                disabled={!driver}
                onClick={() => dispatch({ type: "clear", slot })}
                aria-label={`Clear P${slot + 1}`}
                className="min-h-11 min-w-11 rounded-md text-text-muted disabled:opacity-20"
              >
                ✕
              </button>
            </li>
          );
        })}
      </ol>
      <section className="space-y-2">
        <h3 className="text-sm text-text-muted">{isFull ? "Top 10 full: clear a slot to add someone" : "Add a driver"}</h3>
        <ul className="divide-y divide-border rounded-lg border border-border">
          {remaining.map((driver) => (
            <li key={driver.driverId}>
              <button
                type="button"
                disabled={isFull}
                onClick={() => dispatch({ type: "place", driverId: driver.driverId })}
                className="flex min-h-11 w-full items-center gap-3 px-3 text-left disabled:opacity-40"
              >
                <TeamStripe driver={driver} />
                <span className="flex-1">{driver.name}</span>
                <span className="text-text-muted">+</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
};

const VARIANTS: Record<VariantKey, (props: PickerProps) => React.ReactNode> = { A: VariantA, B: VariantB, C: VariantC };

const code = (driverId: string | null) => (driverId ? (byId.get(driverId)?.code ?? `?${driverId}`) : null);

// The picker plus the controls every variant shares, and the live state underneath.
export const PickerPrototype = ({ variant, saved }: { variant: VariantKey; saved: (string | null)[] }) => {
  const { state, last, dispatch } = usePicker(saved);
  const [submitted, setSubmitted] = useState<string | null>(null);
  const Component = VARIANTS[variant];
  const isDirty = state.slots.some((driverId, slot) => driverId !== saved[slot]);
  const filled = state.slots.filter(Boolean).length;

  const save = () =>
    setSubmitted(
      filled < 10
        ? `Refused by the use-case: ${filled} of 10 Picks.`
        : `Would submit pick=${state.slots.map(code).join(", pick=")}`,
    );

  return (
    <div className="space-y-4 pb-24">
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={() => dispatch({ type: "copy", from: SAVED_QUALIFYING, regularDriverIds: REGULAR_IDS })}>
          Copy from Qualifying
        </Button>
        <Button type="button" disabled={!isDirty} onClick={() => dispatch({ type: "reset", saved })}>
          Reset to saved
        </Button>
      </div>
      <Component state={state} dispatch={dispatch} />
      <div className="flex items-center gap-3">
        <Button type="button" variant="primary" onClick={save}>
          Save Race Prediction
        </Button>
        <span className="text-sm text-text-muted">{isDirty ? "Unsaved changes" : "Saved"}</span>
      </div>
      {submitted && <p className="text-sm">{submitted}</p>}

      <details open className="rounded-lg border border-dashed border-text-muted p-3 text-xs">
        <summary className="cursor-pointer font-semibold">Prototype: reducer state</summary>
        <pre className="mt-2 overflow-x-auto whitespace-pre-wrap">
          {JSON.stringify(
            {
              last: last && { ...last, ...("from" in last ? { from: last.from.map(code) } : {}), ...("regularDriverIds" in last ? { regularDriverIds: "…22" } : {}) },
              selected: state.selected === null ? null : `P${state.selected + 1}`,
              slots: state.slots.map((driverId, slot) => `P${slot + 1} ${code(driverId) ?? "—"}`),
            },
            null,
            1,
          )}
        </pre>
      </details>
    </div>
  );
};

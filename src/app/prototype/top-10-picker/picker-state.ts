// PROTOTYPE (issue #38), throwaway: never merge. The picker state from spec #32 "Top 10 picker", in
// the rough shape the real reducer might take, so every variant drives the same state and the panel
// under the picker shows exactly what changed. Not tested on purpose: this is what the prototype probes.

export type Driver = { driverId: string; code: string; name: string; team: string };

export type PickerState = {
  // Ten slots, index 0 is P1. A driverId or null for an empty slot.
  slots: (string | null)[];
  // The slot tapped last, waiting for a driver or for a second slot to swap with.
  selected: number | null;
};

export type PickerAction =
  | { type: "place"; driverId: string } // into the selected slot, else the first empty one
  | { type: "select"; slot: number | null }
  | { type: "clear"; slot: number }
  | { type: "move"; slot: number; direction: "up" | "down" }
  | { type: "swap"; a: number; b: number }
  | { type: "copy"; from: (string | null)[]; regularDriverIds: string[] }
  | { type: "reset"; saved: (string | null)[] };

export const EMPTY: (string | null)[] = Array(10).fill(null);

export const pickerReducer = (state: PickerState, action: PickerAction): PickerState => {
  const slots = [...state.slots];
  switch (action.type) {
    case "place": {
      const already = slots.indexOf(action.driverId);
      const target = state.selected ?? slots.indexOf(null);
      if (target === -1) return state; // full and nothing selected
      if (already !== -1) {
        // The driver is already picked: placing them elsewhere swaps the two slots.
        slots[already] = slots[target];
      }
      slots[target] = action.driverId;
      // After filling a selected slot, move the selection on to the next empty one (if any).
      const nextEmpty = state.selected === null ? null : slots.indexOf(null);
      return { slots, selected: nextEmpty === -1 ? null : nextEmpty };
    }
    case "select":
      return { ...state, selected: action.slot };
    case "clear":
      slots[action.slot] = null;
      return { slots, selected: state.selected };
    case "move": {
      const other = action.direction === "up" ? action.slot - 1 : action.slot + 1;
      if (other < 0 || other > 9) return state;
      [slots[action.slot], slots[other]] = [slots[other], slots[action.slot]];
      return { slots, selected: state.selected === action.slot ? other : state.selected };
    }
    case "swap":
      [slots[action.a], slots[action.b]] = [slots[action.b], slots[action.a]];
      return { slots, selected: null };
    case "copy": {
      // Keep only drivers still on the Regular Driver list, closing the gaps, in order.
      const kept = action.from.filter((id): id is string => id !== null && action.regularDriverIds.includes(id));
      return { slots: [...kept, ...Array(10 - kept.length).fill(null)], selected: null };
    }
    case "reset":
      return { slots: [...action.saved], selected: null };
  }
};

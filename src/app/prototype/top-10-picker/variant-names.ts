// PROTOTYPE (issue #38), throwaway. Kept out of variants.tsx: a server page sees a "use client"
// module's exports only as client references, not as data.
export const VARIANT_NAMES = {
  A: "Tap driver, fills next slot",
  B: "Tap slot, then driver",
  C: "List with ↑↓",
} as const;
export type VariantKey = keyof typeof VARIANT_NAMES;

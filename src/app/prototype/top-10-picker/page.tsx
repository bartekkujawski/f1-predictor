// PROTOTYPE (issue #38), throwaway, lives only on the prototype/top-10-picker branch.
//
// Three tap-to-pick Top 10 picker variants, switchable via ?variant=A|B|C, on a throwaway route.
// Sub-shape B on purpose: the real Session page needs a signed-in Member, and Google sign-in does not
// work on a phone opening the dev server by its LAN address. So the page fakes an open Race instead.
// ?saved=none starts from no saved Prediction.
//
// Run: npm run prototype, then open http://<this computer's LAN IP>:3000/prototype/top-10-picker

import { Suspense } from "react";
import { Badge } from "../../../ui/badge";
import { PrototypeSwitcher } from "../../../ui/prototype-switcher";
import { SAVED_RACE } from "./fake-data";
import { EMPTY } from "./picker-state";
import { VARIANT_NAMES, type VariantKey } from "./variant-names";
import { PickerPrototype } from "./variants";

export default async function TopTenPickerPrototype({ searchParams }: PageProps<"/prototype/top-10-picker">) {
  const params = await searchParams;
  const variant: VariantKey = params.variant === "B" || params.variant === "C" ? params.variant : "A";
  const saved = params.saved === "none" ? EMPTY : SAVED_RACE;

  return (
    <main className="space-y-4">
      <p className="text-sm text-text-muted">Round 24: Abu Dhabi Grand Prix</p>
      <div className="flex items-center gap-2">
        <h1 className="text-2xl font-bold">Race</h1>
        <Badge tone="accent">Open</Badge>
      </div>
      <p className="text-sm text-text-muted">Locks in 1 d 4 h</p>
      {/* The key remounts the picker, so each variant starts from the saved Prediction. */}
      <PickerPrototype key={`${variant}-${params.saved}`} variant={variant} saved={saved} />
      <Suspense>
        <PrototypeSwitcher variants={Object.entries(VARIANT_NAMES).map(([key, name]) => ({ key, name }))} />
      </Suspense>
    </main>
  );
}

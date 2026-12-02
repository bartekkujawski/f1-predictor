"use client";

// PROTOTYPE tooling, throwaway: the floating bar that flips a prototype route between its variants via
// ?variant=, with ← and → as shortcuts. Renders nothing in a production build.

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";

export const PrototypeSwitcher = ({ variants }: { variants: { key: string; name: string }[] }) => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const current = Math.max(0, variants.findIndex((variant) => variant.key === searchParams.get("variant")));

  const go = (step: number) => {
    const params = new URLSearchParams(searchParams);
    params.set("variant", variants[(current + step + variants.length) % variants.length].key);
    router.replace(`${pathname}?${params}`, { scroll: false });
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (target.closest("input, textarea, select, [contenteditable]")) return;
      if (event.key === "ArrowLeft") go(-1);
      if (event.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (process.env.NODE_ENV === "production") return null;

  return (
    <div className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1 rounded-full bg-white px-2 py-1 text-sm font-semibold text-black shadow-xl">
      <button type="button" onClick={() => go(-1)} aria-label="Previous variant" className="min-h-10 min-w-10">
        ←
      </button>
      <span className="whitespace-nowrap">
        {variants[current].key} ({variants[current].name})
      </span>
      <button type="button" onClick={() => go(1)} aria-label="Next variant" className="min-h-10 min-w-10">
        →
      </button>
    </div>
  );
};

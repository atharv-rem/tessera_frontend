"use client";

import dynamic from "next/dynamic";
import { useSyncExternalStore } from "react";
import type { RunResults } from "./run-results";

/* The sideways canvas (and React Flow with it) is only loaded on wide screens;
   phones get the timeline and never download it. */
const PipelineFlow = dynamic(() => import("./pipeline-flow"), {
  ssr: false,
  loading: () => <div className="h-svh w-full bg-(--band)" />,
});

const WIDE = "(min-width: 48rem)"; // Tailwind's md, where how-it-works swaps the two

const subscribe = (change: () => void) => {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", change);
  return () => query.removeEventListener("change", change);
};

export default function DesktopPipeline({ results }: { results: RunResults }) {
  const wide = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(WIDE).matches,
    () => false,
  );
  return wide ? <PipelineFlow results={results} /> : null;
}

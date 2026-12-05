"use client";

import { useState } from "react";
// The CSS-only glyph: copy-button.tsx itself would bring the animation library with it.
import { CopyGlyph } from "@/components/arc/copy-button/copy-glyph";
import { useCopyFeedback } from "@/components/arc/lib/use-copy-feedback";

/* "Try it in one command", word for word from the Tessera README
   (https://github.com/AthulRm18/Tessera#try-it). Keep the two in step. */
const CHECK =
  'cd ~ && git clone https://github.com/AthulRm18/Tessera.git tessera-check && cd tessera-check && docker run --rm -it -v /var/run/docker.sock:/var/run/docker.sock -v "$PWD:$PWD" -v /tmp:/tmp -w "$PWD" python:3.12-slim bash scripts/clean_container_check.sh';

const SHELLS = [
  { id: "linux", label: "Linux / WSL2", prompt: "$", command: CHECK },
  { id: "windows", label: "PowerShell", prompt: ">", command: `wsl -e bash -lc '${CHECK}'` },
] as const;

/** The one command that runs the whole check, above the repo window: pick a shell, then copy. */
export function RunCommand() {
  const [shell, setShell] = useState<(typeof SHELLS)[number]>(SHELLS[0]);
  const { state, copy, reset } = useCopyFeedback(1800);

  return (
    <div className="run-command relative z-[2] flex w-full max-w-[300px] flex-col items-center gap-2 sm:max-w-[540px] sm:gap-2.5">
      <div role="group" aria-label="Shell" className="flex gap-1">
        {SHELLS.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={s.id === shell.id}
            onClick={() => {
              setShell(s);
              reset();
            }}
            className={`nav-glass cursor-pointer rounded-md px-2.5 py-0.5 text-[11px] font-semibold sm:px-3 sm:py-1 sm:text-xs text-white backdrop-blur-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${s.id === shell.id ? "" : "opacity-65 hover:opacity-100"}`}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="run-pill flex w-full items-center gap-2 rounded-[10px] py-1 pr-1 pl-3.5 text-left font-mono text-[11.5px] sm:gap-3 sm:rounded-xl sm:py-1.5 sm:pr-1.5 sm:pl-5 sm:text-[13px]">
        <span aria-hidden className="font-bold text-(--run-accent) select-none">
          {shell.prompt}
        </span>
        {/* One line; the rest is reached by scrolling it sideways. */}
        <code tabIndex={0} className="run-text min-w-0 flex-1 overflow-x-auto py-1.5 font-bold sm:py-2 whitespace-nowrap">
          {shell.command}
        </code>
        <button
          type="button"
          onClick={() => void copy(shell.command)}
          aria-label={`Copy the ${shell.label} command`}
          className="flex size-8 shrink-0 cursor-pointer sm:size-10 items-center justify-center rounded-md text-(--run-accent) transition duration-150 hover:bg-(--run-accent)/12 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--run-accent) [&_svg]:size-[18px] [&_svg]:[stroke-width:2.75] sm:[&_svg]:size-[22px]"
        >
          {/* Reduced motion is honoured by the glyph's stylesheet. */}
          <CopyGlyph state={state} size={22} />
        </button>
        <span role="status" className="sr-only">
          {state === "copied" ? "Copied" : state === "error" ? "Could not copy" : ""}
        </span>
      </div>

      <p className="run-note text-center text-[11px] font-medium text-balance text-white sm:text-xs">Needs only Docker. Runs the whole check in about 15 minutes.</p>
    </div>
  );
}

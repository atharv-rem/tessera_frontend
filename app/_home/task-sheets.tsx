/*
 * The tests, diff and checks sheets of "Inside one verified task". Rendered in
 * the browser by the switcher (task-explorer.tsx), from the raw files, and only
 * for the sheet on show. Rendering them on the server instead sent every line of
 * every task as markup in the page's payload (about a megabyte).
 * Long lines wrap, so nothing is clipped.
 */
import type { CheckGroup } from "./home-data";

const muted = "text-[#52525b] dark:text-[#a1a1aa]";
const line = "border-[#e4e4e7] dark:border-[#27272a]";

/**
 * Numbered lines; `tone` colours one line. The layout and the numbers come from
 * .code-lines in globals.css (a CSS counter), so each line is one bare <li>: a
 * test file is hundreds of lines, and per-line classes were most of its markup.
 */
function Lines({ source, tone }: { source: string; tone: (text: string) => string }) {
  return (
    <ol className="code-lines py-2 font-mono text-[12.5px] leading-[1.65] text-neutral-800">
      {source.replace(/\n$/, "").split("\n").map((text, i) => {
        const className = tone(text);
        return (
          <li key={i} className={className || undefined}>
            {text || " "}
          </li>
        );
      })}
    </ol>
  );
}

const pythonTone = (text: string) => {
  if (/^\s*#\s*AC\d/.test(text)) return "font-semibold text-[#1f6fb2] dark:text-[#7cc6fa]";
  return /^\s*#/.test(text) ? muted : "";
};

export function TestsView({ files }: { files: { name: string; contents: string }[] }) {
  return (
    <>
      {files.map((file) => (
        <div key={file.name} className={`border-t first:border-t-0 ${line}`}>
          {files.length > 1 && <p className={`px-4 pt-3 font-mono text-[12px] sm:px-6 ${muted}`}>{file.name}</p>}
          <Lines source={file.contents} tone={pythonTone} />
        </div>
      ))}
    </>
  );
}

const diffTone = (text: string) => {
  if (/^(diff |index |--- |\+\+\+ |new file)/.test(text)) return `font-semibold ${muted}`;
  if (text.startsWith("@@")) return "text-[#1f6fb2] dark:text-[#7cc6fa]";
  if (text.startsWith("+")) return "bg-emerald-500/10 text-emerald-900 dark:text-emerald-200";
  if (text.startsWith("-")) return "bg-red-500/10 text-red-900 dark:text-red-200";
  return "";
};

export function DiffView({ patch }: { patch: string }) {
  return <Lines source={patch} tone={diffTone} />;
}

const mark = {
  passed: { sign: "✓", className: "text-emerald-600 dark:text-emerald-400" },
  failed: { sign: "✗", className: "text-red-600 dark:text-red-400" },
  not_run: { sign: "–", className: muted },
};

export function ChecksView({ groups }: { groups: CheckGroup[] }) {
  return (
    <div className="flex flex-col gap-2 p-3 sm:p-5">
      {groups.map((group, i) => (
        // The group with the most checks starts open.
        <details key={group.title} open={i === 1} className={`group rounded-lg border ${line}`}>
          <summary className="flex cursor-pointer list-none items-center gap-3 rounded-lg px-4 py-2 hover:bg-black/[0.02] focus-visible:outline-2 focus-visible:outline-neutral-900 dark:hover:bg-[#ffffff08] [&::-webkit-details-marker]:hidden">
            <span aria-hidden className={`text-[11px] transition-transform group-open:rotate-90 ${muted}`}>
              ▶
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-semibold text-neutral-900">{group.title}</span>
              <span className={`block text-[12.5px] ${muted}`}>{group.summary}</span>
            </span>
            <span className={`shrink-0 font-mono text-[12.5px] tabular-nums ${group.passed === group.checks.length ? mark.passed.className : mark.failed.className}`}>
              {group.passed}/{group.checks.length} {group.passed === group.checks.length ? "✓" : "✗"}
            </span>
          </summary>
          <ul className={`border-t px-4 py-1.5 ${line}`}>
            {group.checks.map((check) => (
              <li key={check.label} className="flex flex-wrap items-baseline gap-x-3 py-1 text-[13px]">
                <span aria-hidden className={mark[check.status].className}>
                  {mark[check.status].sign}
                </span>
                <span className="text-neutral-900">{check.label}</span>
                <span className="sr-only">: {check.status.replace("_", " ")}.</span>
                <span className={`ml-auto text-right text-[12.5px] ${muted}`}>{check.detail}</span>
              </li>
            ))}
          </ul>
        </details>
      ))}
    </div>
  );
}

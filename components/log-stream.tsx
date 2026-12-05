"use client";

/*
 * Log Stream from devl.dev (MIT, https://devl.dev/r/log-stream.json), adapted
 * to a finished log: no streaming, pause, follow or entrance animation. run.log
 * has no timestamps, services or levels, so the columns are the file's line
 * number and the task, and the levels come from what each line says. Kept from
 * the original: level toggles with counts, search that highlights as it
 * filters, and runs of similar lines folded into one "N similar" row.
 * Added: ?filter= and #L123 links, and an accepted/rejected scope.
 */
import { ChevronRightIcon, SearchIcon, XIcon } from "lucide-react";
import Link from "next/link";
import { Fragment, type ReactNode, useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";

export type LogLevel = "output" | "pass" | "fail" | "repair";
export type LogOutcome = "accepted" | "rejected";

export interface LogLine {
  /** Line number in run.log of the first wrapped part, and of the last. */
  n: number;
  end: number;
  text: string;
  level: LogLevel;
  /** A ✗ line, whichever level it is filed under. */
  failed: boolean;
  /** An ACCEPTED or REJECTED verdict, or a task's opening line: shown bold. */
  strong: boolean;
  task: string | null;
  outcome: LogOutcome | null;
  opensTask: boolean;
}

const LEVELS: { id: LogLevel; label: string; short: string; text: string; dot: string; row: string }[] = [
  { id: "output", label: "Output", short: "OUT", text: "text-muted-foreground", dot: "bg-muted-foreground/60", row: "" },
  { id: "pass", label: "Passed", short: "OK", text: "text-emerald-700 dark:text-emerald-400", dot: "bg-emerald-500", row: "" },
  { id: "fail", label: "Failed", short: "ERR", text: "text-red-700 dark:text-red-400", dot: "bg-red-500", row: "bg-red-500/[0.07]" },
  { id: "repair", label: "Repairs", short: "FIX", text: "text-amber-700 dark:text-amber-400", dot: "bg-amber-500", row: "bg-amber-500/[0.09]" },
];
const levelInfo = Object.fromEntries(LEVELS.map((l) => [l.id, l])) as Record<LogLevel, (typeof LEVELS)[number]>;
const ALL_LEVELS = LEVELS.map((l) => l.id);

/** What `?filter=` in a link switches on. */
const FILTERS: Record<string, { levels?: LogLevel[]; outcome?: LogOutcome }> = {
  repairs: { levels: ["repair"] },
  checks: { levels: ["pass", "fail"] },
  accepted: { outcome: "accepted" },
  rejected: { outcome: "rejected" },
};

const FOLD_AFTER = 3;
const template = (m: string) => m.trim().replace(/\b[0-9a-f]{6,}\b/gi, "#").replace(/\d+(\.\d+)?/g, "#");
const keyOf = (l: LogLine) => `${l.level}|${l.task}|${template(l.text)}`;

const COLUMNS = "grid grid-cols-[34px_30px_minmax(0,1fr)] items-baseline gap-x-2.5 px-3 sm:grid-cols-[34px_30px_64px_minmax(0,1fr)]";
const chip =
  "inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring";
const chipOn = "border-border bg-background text-foreground shadow-xs/5";
const chipOff = "border-transparent text-muted-foreground hover:text-foreground";

function Mark({ text, q }: { text: string; q: string }) {
  if (!q) return <>{text}</>;
  const out: ReactNode[] = [];
  const lower = text.toLowerCase();
  let at = 0;
  let hit = lower.indexOf(q);
  while (hit !== -1) {
    out.push(text.slice(at, hit));
    out.push(
      <mark className="rounded-sm bg-amber-400/40 text-inherit" key={hit}>
        {text.slice(hit, hit + q.length)}
      </mark>,
    );
    at = hit + q.length;
    hit = lower.indexOf(q, at);
  }
  out.push(text.slice(at));
  return <>{out}</>;
}

function Row({ line, q, nested, target }: { line: LogLine; q: string; nested?: boolean; target: boolean }) {
  const lvl = levelInfo[line.level];
  return (
    <div
      className={cn(
        COLUMNS,
        "py-[3px]",
        !nested && lvl.row,
        line.opensTask && "mt-2 bg-muted/60",
        nested && "ps-6",
        target && "bg-sky-500/15 shadow-[inset_3px_0_0_var(--foreground)]",
      )}
      id={`L${line.n}`}
    >
      <a aria-label={`Line ${line.n}`} className="text-end text-muted-foreground tabular-nums hover:text-foreground hover:underline" href={`#L${line.n}`}>
        {line.n}
      </a>
      <span className={cn("font-semibold", lvl.text)}>{lvl.short}</span>
      {line.task ? (
        <Link className="truncate text-muted-foreground hover:text-foreground hover:underline max-sm:hidden" href={`/dashboard/tasks/${line.task}`}>
          {line.task}
        </Link>
      ) : (
        <span className="truncate text-muted-foreground max-sm:hidden">run</span>
      )}
      <span
        className={cn(
          "min-w-0 whitespace-pre-wrap break-words",
          line.level === "pass" && "text-emerald-800 dark:text-emerald-300",
          line.failed && "text-red-700 dark:text-red-300",
          line.strong && "font-semibold",
        )}
      >
        <Mark q={q} text={line.text} />
        {line.opensTask && line.task ? (
          <Link className="ms-3 font-sans font-medium text-foreground text-xs underline underline-offset-2" href={`/dashboard/tasks/${line.task}`}>
            Open {line.task} ({line.outcome}) →
          </Link>
        ) : null}
      </span>
    </div>
  );
}

type Item = { kind: "line"; line: LogLine } | { kind: "group"; id: number; lines: LogLine[] };

export function LogStream({ lines, title = "Log", className }: { lines: LogLine[]; title?: string; className?: string }) {
  const [levels, setLevels] = useState<Set<LogLevel>>(new Set(ALL_LEVELS));
  const [outcome, setOutcome] = useState<LogOutcome | null>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<Set<number>>(new Set());
  const [target, setTarget] = useState<number | null>(null);

  const q = query.trim().toLowerCase();
  const scoped = useMemo(() => (outcome ? lines.filter((l) => l.outcome === outcome) : lines), [lines, outcome]);
  const counts = useMemo(() => {
    const c: Record<LogLevel, number> = { output: 0, pass: 0, fail: 0, repair: 0 };
    for (const l of scoped) c[l.level]++;
    return c;
  }, [scoped]);
  const filtered = useMemo(
    () => scoped.filter((l) => levels.has(l.level) && (!q || l.text.toLowerCase().includes(q) || l.task?.includes(q))),
    [scoped, levels, q],
  );
  const items = useMemo(() => {
    const out: Item[] = [];
    let i = 0;
    while (i < filtered.length) {
      const key = keyOf(filtered[i]);
      let j = i + 1;
      while (j < filtered.length && keyOf(filtered[j]) === key) j++;
      if (j - i >= FOLD_AFTER) out.push({ kind: "group", id: filtered[i].n, lines: filtered.slice(i, j) });
      else for (let k = i; k < j; k++) out.push({ kind: "line", line: filtered[k] });
      i = j;
    }
    return out;
  }, [filtered]);

  useEffect(() => {
    const preset = FILTERS[new URLSearchParams(window.location.search).get("filter") ?? ""];
    if (preset) {
      setLevels(new Set(preset.levels ?? ALL_LEVELS));
      setOutcome(preset.outcome ?? null);
    }
    const jump = () => {
      const n = Number(/^#L(\d+)$/.exec(window.location.hash)?.[1]);
      if (!n) return;
      // A wrapped line is listed under the number of its first part.
      const line = lines.find((l) => n >= l.n && n <= l.end);
      if (!line) return;
      // Show everything, so the line is there, and open the fold it may sit in.
      setLevels(new Set(ALL_LEVELS));
      setOutcome(null);
      setQuery("");
      setTarget(line.n);
    };
    jump();
    window.addEventListener("hashchange", jump);
    return () => window.removeEventListener("hashchange", jump);
  }, [lines]);

  useEffect(() => {
    if (target === null) return;
    const group = items.find((i) => i.kind === "group" && i.lines.some((l) => l.n === target));
    if (group?.kind === "group" && !open.has(group.id)) {
      setOpen((s) => new Set(s).add(group.id));
      return;
    }
    document.getElementById(`L${target}`)?.scrollIntoView({ block: "center" });
    // Scroll once per target (and again after its fold opens), not on every filter change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, open]);

  /** A link's ?filter= or #L no longer describes the view once it is changed by hand. */
  const clearLink = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete("filter");
    url.hash = "";
    history.replaceState(null, "", url);
    setTarget(null);
  };
  const toggleLevel = (lvl: LogLevel) => {
    clearLink();
    setLevels((s) => {
      // From "everything on", a first click shows just that level; after that, clicks add and remove.
      if (s.size === ALL_LEVELS.length) return new Set([lvl]);
      const next = new Set(s);
      if (!next.delete(lvl)) next.add(lvl);
      return next.size ? next : new Set(ALL_LEVELS);
    });
  };
  const toggleOpen = (id: number) =>
    setOpen((s) => {
      const next = new Set(s);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  return (
    <div className={cn("flex w-full min-w-0 flex-col overflow-hidden rounded-2xl border bg-card text-card-foreground text-sm", className)}>
      <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2.5">
        <div aria-label="Levels" className="flex w-full flex-wrap items-center gap-x-1.5 gap-y-[3px] sm:w-auto sm:gap-1" role="group">
          {LEVELS.map((l, i) => {
            const on = levels.has(l.id);
            return (
              <Fragment key={l.id}>
                {/* Phones: two pills to a line, each at its own width. */}
                {i === 2 ? <span aria-hidden="true" className="w-full sm:hidden" /> : null}
                <button aria-pressed={on} className={cn(chip, on ? chipOn : chipOff)} onClick={() => toggleLevel(l.id)} type="button">
                  <span className={cn("size-1.5 rounded-full", l.dot, !on && "opacity-40")} />
                  {l.label}
                  <span className="text-muted-foreground tabular-nums">{counts[l.id]}</span>
                </button>
              </Fragment>
            );
          })}
        </div>
        <div aria-label="Tasks" className="flex w-full items-center gap-1 max-sm:border-t max-sm:pt-2 sm:w-auto sm:border-s sm:ps-2" role="group">
          {([null, "accepted", "rejected"] as const).map((o) => (
            <button
              aria-pressed={outcome === o}
              className={cn(chip, outcome === o ? chipOn : chipOff)}
              key={o ?? "all"}
              onClick={() => {
                clearLink();
                setOutcome(o);
              }}
              type="button"
            >
              {o === null ? "All tasks" : o === "accepted" ? "Accepted" : "Rejected"}
            </button>
          ))}
        </div>
        <label className="flex h-8 min-w-[180px] flex-1 items-center rounded-lg border border-input bg-background has-focus-visible:ring-2 has-focus-visible:ring-ring">
          <SearchIcon aria-hidden="true" className="ms-2 size-3.5 shrink-0 text-muted-foreground" />
          <input
            aria-label="Search the log"
            className="h-full min-w-0 flex-1 bg-transparent px-1.5 text-xs outline-none placeholder:text-muted-foreground"
            onChange={(e) => {
              clearLink();
              setQuery(e.target.value);
            }}
            onKeyDown={(e) => e.key === "Escape" && setQuery("")}
            placeholder="Search"
            value={query}
          />
          {query && (
            <button aria-label="Clear search" className="me-1 grid size-6 place-items-center rounded-md text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring" onClick={() => setQuery("")} type="button">
              <XIcon className="size-3" />
            </button>
          )}
        </label>
      </div>

      <div
        aria-label={title}
        className="h-[calc(100svh-19rem)] min-h-[320px] overflow-y-auto py-1 font-mono text-[11.5px] leading-[18px] outline-none [scrollbar-width:thin] focus-visible:shadow-[inset_0_0_0_2px_var(--ring)]"
        role="region"
        tabIndex={0}
      >
        {items.length === 0 && (
          <div className="grid h-full place-items-center px-6 text-center font-sans">
            <div>
              <p className="font-medium text-sm">{q ? `No lines match “${query.trim()}”` : "No lines to show"}</p>
              <p className="mt-1 text-muted-foreground text-xs">Try fewer words or turn on more levels.</p>
            </div>
          </div>
        )}
        {items.map((item) => {
          if (item.kind === "line") return <Row key={item.line.n} line={item.line} q={q} target={target === item.line.n} />;
          const isOpen = open.has(item.id);
          const first = item.lines[0];
          const lvl = levelInfo[first.level];
          return (
            <div className={lvl.row} key={item.id}>
              <button
                aria-expanded={isOpen}
                className={cn(COLUMNS, "w-full py-[3px] text-start outline-none hover:bg-accent/60 focus-visible:shadow-[inset_0_0_0_2px_var(--ring)]")}
                onClick={() => toggleOpen(item.id)}
                type="button"
              >
                <span className="text-end text-muted-foreground tabular-nums">{first.n}</span>
                <span className={cn("font-semibold", lvl.text)}>{lvl.short}</span>
                <span className="truncate text-muted-foreground max-sm:hidden">{first.task ?? "run"}</span>
                <span className="flex min-w-0 items-baseline gap-2">
                  <span className="min-w-0 truncate">
                    <Mark q={q} text={first.text.trim()} />
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-0.5 self-center rounded-full bg-muted px-1.5 font-medium font-sans text-[10.5px] text-muted-foreground tabular-nums leading-4">
                    <ChevronRightIcon className={cn("size-2.5", isOpen && "rotate-90")} />
                    {item.lines.length} similar
                  </span>
                </span>
              </button>
              {isOpen && (
                <div className="ms-3 border-border border-s-2">
                  {item.lines.map((l) => (
                    <Row key={l.n} line={l} nested q={q} target={target === l.n} />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex h-9 items-center justify-end border-t px-3 text-muted-foreground text-xs">
        <span aria-live="polite" className="tabular-nums">
          {filtered.length === lines.length ? `${lines.length} lines` : `${filtered.length} of ${lines.length} lines`} · blank lines hidden
        </span>
      </div>
    </div>
  );
}

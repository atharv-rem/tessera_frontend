"use client";

import { CheckIcon, CircleIcon, LoaderIcon, PlayIcon, RotateCcwIcon, SkipForwardIcon, SquareTerminalIcon } from "lucide-react";
import dynamic from "next/dynamic";
import { memo, useEffect, useId, useRef, useState } from "react";
import { SYNTAX, highlight, outputTone } from "@/components/shell-highlight";
import { cn } from "@/lib/utils";
import type { ReplayRun, ReplayStep } from "../_lib/check-steps";
import type { MenuData } from "../_lib/menu-types";

/* The menu only opens after the check has printed, so its code (with react-markdown) and its
   data (~160 KB, /dashboard/terminal/menu.json) load when the check starts, not with the page. */
const loadMenuModule = () => import("./tessera-menu");
const TesseraMenu = dynamic(() => loadMenuModule().then((m) => m.TesseraMenu), { ssr: false });

let menuRequest: Promise<MenuData> | null = null;
function loadMenuData(): Promise<MenuData> {
  menuRequest ??= fetch("/dashboard/terminal/menu.json")
    .then((r) => (r.ok ? (r.json() as Promise<MenuData>) : Promise.reject(new Error(`menu.json: ${r.status}`))))
    .catch((err) => {
      menuRequest = null; // let the next run try again
      throw err;
    });
  return menuRequest;
}

/* Replays the README's one-command check. Nothing runs: once the command is entered, the
   recorded log prints step by step, a few lines per frame. Then, as the script does when a
   person is watching (`docker run -it`), it opens the Tessera menu. */

/** How long one step's output takes to print, whatever its length. */
const MIN_MS = 900;
const MAX_MS = 6000;
const MS_PER_LINE = 70;
/** Pause between one step's last line and the next step's header. */
const GAP_MS = 500;

type Entry = { kind: "check" } | { kind: "typed"; text: string; cwd: string } | { kind: "note"; text: string; tone?: "error" | "muted" };

type ScriptLine = { kind: "comment" | "command" | "continuation"; text: string; cwd: string; gap: boolean };

/** The README's script as typed lines; the prompt follows its `cd` lines. */
function parseScript(script: string | undefined, start = "~") {
  const lines: ScriptLine[] = [];
  let cwd = start;
  let continued = false;
  let gap = false;
  for (const text of (script ?? "").split(/\r?\n/)) {
    if (!text.trim()) {
      gap = lines.length > 0;
      continued = false;
      continue;
    }
    const kind: ScriptLine["kind"] = continued ? "continuation" : text.trimStart().startsWith("#") ? "comment" : "command";
    lines.push({ kind, text, cwd, gap });
    gap = false;
    continued = kind !== "comment" && text.endsWith("\\");
    const cd = kind === "command" ? /^cd\s+(\S+)\s*$/.exec(text)?.[1] : undefined;
    if (cd) cwd = /^[~/]/.test(cd) ? cd : `${cwd === "~" ? "~" : cwd}/${cd}`;
  }
  return { lines, cwd };
}

const norm = (s: string) => s.trim().replace(/\s+/g, " ");

function seconds(s: number | null) {
  if (s == null) return "";
  return s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s}s`;
}

function runLabel(r: ReplayRun) {
  const date = new Date(r.at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  return [date, r.commit ? `commit ${r.commit}` : r.file, r.totalS ? seconds(r.totalS) : null].filter(Boolean).join(" · ");
}

function Prompt({ cwd }: { cwd: string }) {
  return (
    <span className="select-none">
      <span className="font-medium text-sky-600 dark:text-sky-400">{cwd}</span>
      <span className="ms-[1ch] me-[1ch] font-bold text-emerald-600 dark:text-emerald-400">❯</span>
    </span>
  );
}

function Highlighted({ text, command }: { text: string; command: boolean }) {
  return highlight(text, command).map((t, n) => (
    <span key={n} className={t.kind && SYNTAX[t.kind]}>
      {t.text}
    </span>
  ));
}

/** The README's script as typed. Memoized: it never changes while the output prints below it. */
const ScriptEcho = memo(function ScriptEcho({ lines }: { lines: ScriptLine[] }) {
  return lines.map((line, i) => (
    <div key={i} className={cn("whitespace-pre-wrap [overflow-wrap:anywhere]", line.gap && "mt-2")}>
      {line.kind === "comment" ? (
        <span className="italic text-[var(--text-muted)]">{line.text}</span>
      ) : (
        <>
          {line.kind === "command" ? <Prompt cwd={line.cwd} /> : null}
          <Highlighted text={line.text} command={line.kind === "command"} />
        </>
      )}
    </div>
  ));
});

/** One step's header and output. Memoized: steps that have finished printing skip the per-frame re-render. */
const StepBlock = memo(function StepBlock({ step, id, shown }: { step: ReplayStep; id: string; shown: number }) {
  const lines = shown >= step.output.length ? step.output : step.output.slice(0, shown);
  return (
    <section id={id} aria-label={step.title} className="scroll-mt-2">
      <div className="mt-2 font-semibold text-sky-700 dark:text-sky-300">
        === [{step.startS}s] {step.title}
      </div>
      {lines.map((line, k) => (
        <div key={k} className={outputTone(line)}>
          {line || " "}
        </div>
      ))}
    </section>
  );
});

export function ReplayTerminal({
  run,
  command,
  before,
}: {
  run: ReplayRun;
  command: string;
  /** Shown above the terminal window, in its column; the step list sits level with its top. */
  before?: React.ReactNode;
}) {
  const steps = run.steps;
  const script = parseScript(command);
  /** The menu's data, fetched when the check starts; null until it arrives, or if it failed. */
  const [menu, setMenu] = useState<MenuData | null>(null);
  const [menuError, setMenuError] = useState(false);

  const [entries, setEntries] = useState<Entry[]>([]);
  /** Steps started so far; they run in order. The last one started may still be printing. */
  const [started, setStarted] = useState(0);
  /** Lines of output shown for the step that is printing. */
  const [shown, setShown] = useState(0);
  const [launched, setLaunched] = useState(false);
  /** The Tessera menu the script opens after the check: not yet, open, or quit with q. */
  const [menuState, setMenuState] = useState<"closed" | "open" | "quit">("closed");
  const [input, setInput] = useState("");
  const [status, setStatus] = useState("");

  const scroller = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  const inputRef = useRef<HTMLInputElement>(null);
  const ids = useId();

  const current = started > 0 ? steps[started - 1] : null;
  const printing = current != null && shown < current.output.length;
  const finished = launched && started === steps.length && !printing;
  const running = launched && !finished;
  /** Where the prompt is: the README's `cd` lines move it once the command has run. */
  const cwd = launched ? script.cwd : "~";

  function reset() {
    setEntries([]);
    setLaunched(false);
    setMenuState("closed");
    setStarted(0);
    setShown(0);
    setInput("");
    setStatus("");
    stick.current = true;
  }

  function launch() {
    // The check prints for a minute or so: time enough to fetch the menu it opens at the end.
    if (!menu) {
      setMenuError(false);
      loadMenuModule().catch(() => {});
      loadMenuData().then(setMenu, () => setMenuError(true));
    }
    setEntries((e) => [...e, { kind: "check" }]);
    setLaunched(true);
    setStarted(1);
    setShown(0);
    setStatus("Running the check");
  }

  /** Print everything that is left at once. */
  function skipToEnd() {
    setStarted(steps.length);
    setShown(steps.at(-1)?.output.length ?? 0);
  }

  // Print the running step a few lines per frame. With reduced motion, all at once.
  useEffect(() => {
    if (!current || !printing) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(current.output.length);
      return;
    }
    const total = current.output.length;
    const ms = Math.min(MAX_MS, Math.max(MIN_MS, total * MS_PER_LINE));
    const t0 = performance.now() - (shown / total) * ms;
    let frame = requestAnimationFrame(function tick(now) {
      const n = Math.min(total, Math.ceil(((now - t0) / ms) * total));
      setShown(n);
      if (n < total) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
    // Restart only when a new step begins; `shown` is read once to resume.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, started]);

  // One command runs the whole check: when a step's output ends, the next step starts.
  useEffect(() => {
    if (!current || printing) return;
    if (started >= steps.length) {
      setStatus("Check finished. The Tessera menu is open: type a number, or q to quit.");
      setMenuState((m) => (m === "closed" ? "open" : m));
      return;
    }
    setStatus(`${current.title} finished`);
    const t = window.setTimeout(() => {
      setStarted(started + 1);
      setShown(0);
    }, GAP_MS);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [printing, started]);

  // Follow the output unless the reader has scrolled up.
  function follow() {
    const el = scroller.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }
  useEffect(follow, [entries, shown, started, menuState, menu]);
  // Also follow output that renders on its own schedule, such as the lazily loaded menu and
  // what it prints: any change inside the terminal scrolls it, unless the reader scrolled up.
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const observer = new MutationObserver(() => {
      if (stick.current) el.scrollTop = el.scrollHeight;
    });
    observer.observe(el, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, []);
  /** scrollTop at the last scroll event: only a move up means the reader left the bottom. */
  const lastTop = useRef(0);

  function note(text: string, tone?: "error" | "muted") {
    setEntries((e) => [...e, { kind: "note", text, tone }]);
  }

  function submit(raw: string) {
    const text = norm(raw);
    setInput("");
    stick.current = true;
    if (running) {
      if (!text) skipToEnd();
      else note("The check is still running. Press Enter on an empty line to skip to the end.", "muted");
      return;
    }
    if (!text) {
      if (!launched) launch();
      return;
    }
    const word = text.toLowerCase();
    if (word === "clear") return setEntries([]);
    if (word === "reset") return reset();
    setEntries((e) => [...e, { kind: "typed", text, cwd }]);
    if (word === "help") {
      return note(
        [
          "This terminal replays a recorded run of the one-command check from the Tessera README.",
          "Nothing runs in your browser: the output is the log of the run shown above.",
          "  Enter     run the one command (it is filled in for you)",
          "  clear     clear the screen",
          "  reset     start again",
        ].join("\n"),
        "muted",
      );
    }
    if (/clean_container_check\.sh/.test(text)) {
      if (launched) return note("The check has already run. Type reset to run it again.", "muted");
      // The typed line stands in for the script, which the check entry prints in full.
      setEntries((e) => e.slice(0, -1));
      return launch();
    }
    return note(`${text.split(" ")[0]}: not part of the recorded check. Press Enter to run the one command, or type help.`, "error");
  }

  const doneSteps = (i: number) => i < started - 1 || (i === started - 1 && !printing);

  return (
    <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
      <div className="grid min-w-0 content-start gap-4">
      {before}
      <figure
        aria-label="Replay terminal"
        className="m-0 flex min-w-0 flex-col overflow-hidden rounded-[var(--radius-surface)] border border-[var(--border)] bg-[var(--surface)] text-sm text-[var(--foreground)]"
      >
        <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border)] bg-[var(--surface-muted)] px-3 py-1.5">
          <SquareTerminalIcon aria-hidden="true" className="size-4 shrink-0" />
          <span className="font-mono text-xs text-[var(--text-muted)]">bash · replay</span>
          <span className="ms-auto font-mono text-xs text-[var(--text-muted)]">{runLabel(run)}</span>
        </div>

        <div
          ref={scroller}
          onScroll={(e) => {
            const el = e.currentTarget;
            // New output arriving between our scroll and this event leaves a gap below that is
            // not the reader's doing, so a gap alone must not stop following: only scrolling up does.
            if (el.scrollHeight - el.scrollTop - el.clientHeight < 24) stick.current = true;
            else if (el.scrollTop < lastTop.current - 1) stick.current = false;
            lastTop.current = el.scrollTop;
          }}
          onClick={(e) => {
            if (window.getSelection()?.toString() || (e.target as HTMLElement).closest("button")) return;
            e.currentTarget.querySelector<HTMLInputElement>("input:last-of-type")?.focus({ preventScroll: true });
            stick.current = true;
          }}
          tabIndex={0}
          aria-label="Terminal output"
          className="h-[min(62vh,560px)] overflow-x-auto overflow-y-auto px-3 py-2 font-mono text-xs font-bold leading-5"
        >
          <div className="italic text-[var(--text-muted)]">
            # Replay of {run.file}: the output the one-command check printed
            {run.timeLogged ? ` on ${run.at.replace("T", " ").replace(/:\d\dZ$/, " UTC")}` : ""}.
            <br /># Press Enter to run it, or type help.
          </div>

          {entries.map((entry, n) => {
            if (entry.kind === "typed")
              return (
                <div key={n} className="whitespace-pre-wrap [overflow-wrap:anywhere]">
                  <Prompt cwd={entry.cwd} />
                  <Highlighted text={entry.text} command />
                </div>
              );
            if (entry.kind === "note")
              return (
                <div
                  key={n}
                  className={cn("mb-2 whitespace-pre-wrap", entry.tone === "error" ? "text-rose-600 dark:text-rose-300" : "text-[var(--text-muted)]")}
                >
                  {entry.text}
                </div>
              );
            return (
              <div key={n} className="mt-2">
                <ScriptEcho lines={script.lines} />
                <div className="whitespace-pre">
                  {steps.slice(0, started).map((step, i) => (
                    // Finished steps get their full length, a value that stays put, so memo skips them.
                    <StepBlock key={i} step={step} id={`${ids}-step-${i}`} shown={i === started - 1 ? shown : step.output.length} />
                  ))}
                </div>
                {running ? (
                  <div className="flex items-center gap-2 text-[var(--text-muted)]">
                    <LoaderIcon aria-hidden="true" className="size-3 animate-spin" /> running…
                  </div>
                ) : (
                  <>
                    {run.totalS != null ? (
                      <div className="mt-2 font-semibold text-sky-700 dark:text-sky-300">=== [{run.totalS}s] done</div>
                    ) : null}
                    {menuState !== "closed" ? (
                      <>
                        {/* What the script prints next when run with -it; the recorded run had no terminal, so its log ends above. */}
                        <div className="mt-2 font-semibold text-sky-700 dark:text-sky-300">
                          === [{run.totalS ?? 0}s] opening the Tessera menu (q to quit)
                        </div>
                        {menu ? (
                          <TesseraMenu
                            data={menu}
                            active={menuState === "open"}
                            onQuit={() => {
                              stick.current = true;
                              setMenuState("quit");
                              setStatus("Menu closed");
                            }}
                            onUpdate={follow}
                          />
                        ) : menuError ? (
                          <div className="text-rose-600 dark:text-rose-300">The menu could not load. Type reset to try again.</div>
                        ) : (
                          <div className="flex items-center gap-2 text-[var(--text-muted)]">
                            <LoaderIcon aria-hidden="true" className="size-3 animate-spin" /> loading the menu…
                          </div>
                        )}
                      </>
                    ) : null}
                    {menuState === "quit" && run.exitCode != null ? <div className="mt-2">EXIT={run.exitCode}</div> : null}
                  </>
                )}
              </div>
            );
          })}

          {running || menuState === "open" ? null : (
            <form
              className={cn("flex items-center", launched && "mt-2")}
              onSubmit={(e) => {
                e.preventDefault();
                submit(input);
              }}
            >
              <Prompt cwd={cwd} />
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={launched ? "type reset to run it again" : "press Enter to run the check"}
                aria-label="Command"
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                className="min-w-0 flex-1 bg-transparent font-mono text-xs text-[var(--foreground)] caret-emerald-500 outline-none placeholder:text-[var(--text-muted)] placeholder:opacity-60"
              />
            </form>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2">
          {running ? (
            <Button onClick={skipToEnd} primary>
              <SkipForwardIcon aria-hidden="true" /> Skip to end
            </Button>
          ) : (
            <Button onClick={launch} disabled={launched} primary>
              <PlayIcon aria-hidden="true" /> Run the check
            </Button>
          )}
          <Button onClick={reset} disabled={!entries.length && !launched}>
            <RotateCcwIcon aria-hidden="true" /> Reset
          </Button>
          <span className="ms-auto text-xs text-[var(--text-muted)]">
            {launched ? `${steps.filter((_, i) => doneSteps(i)).length} of ${steps.length} steps` : `${steps.length} steps`}
          </span>
          <span role="status" className="sr-only">
            {status}
          </span>
        </div>
      </figure>
      </div>

      <nav aria-label="Steps in this check" className="min-w-0 self-start overflow-hidden rounded-[var(--radius-surface)] border border-[var(--border)] bg-[var(--surface)] p-3">
        <h2 className="mb-2 text-sm font-semibold">Steps</h2>
        <ol className="m-0 grid list-none grid-cols-[minmax(0,1fr)] gap-0.5 p-0">
          {steps.map((s, i) => {
            const state = !launched ? "pending" : doneSteps(i) ? "done" : i === started - 1 ? "running" : "pending";
            const Icon = state === "done" ? CheckIcon : state === "running" ? LoaderIcon : CircleIcon;
            const row = (
              <>
                <Icon
                  aria-hidden="true"
                  className={cn("size-3.5", state === "done" && "text-emerald-600 dark:text-emerald-400", state === "running" && "animate-spin")}
                />
                <span className="min-w-0 overflow-hidden font-mono text-ellipsis whitespace-nowrap" title={s.title}>
                  {s.title.replace(/ \(.*\)$/, "")}
                  <span className="sr-only">, {state}</span>
                </span>
                <span className="tabular-nums text-[var(--text-muted)]">{seconds(s.durationS)}</span>
              </>
            );
            const rowClass = cn(
              "grid w-full min-w-0 grid-cols-[14px_minmax(0,1fr)_auto] items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs",
              state === "pending" && "text-[var(--text-muted)]",
            );
            return (
              <li key={i} className="min-w-0">
                {state === "pending" ? (
                  <div className={rowClass}>{row}</div>
                ) : (
                  <button
                    type="button"
                    onClick={() => document.getElementById(`${ids}-step-${i}`)?.scrollIntoView({ block: "start", behavior: "smooth" })}
                    className={cn(rowClass, "cursor-pointer hover:bg-[var(--surface-muted)] focus-visible:outline-2 focus-visible:outline-offset-[-2px]")}
                  >
                    {row}
                  </button>
                )}
              </li>
            );
          })}
        </ol>
        <p className="mt-3 text-xs !leading-[1.35] text-[var(--text-muted)]">
          Times are from the recorded run. Here each step prints in under six seconds.
        </p>
      </nav>
    </div>
  );
}

function Button({ children, primary, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { primary?: boolean }) {
  return (
    <button
      type="button"
      {...props}
      className={cn(
        "inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 [&_svg]:size-3.5",
        primary
          ? "border-transparent bg-[var(--foreground)] text-[var(--surface)]"
          : "border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] hover:bg-[var(--surface-muted)]",
      )}
    >
      {children}
    </button>
  );
}

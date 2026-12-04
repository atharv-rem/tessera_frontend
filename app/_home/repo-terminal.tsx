"use client";

import { Fragment, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import session from "@/data/terminal-session.json";

/*
 * The editor's built-in terminal: it replays a real Tessera session (cut from
 * a clean-container log by scripts/sync-repo-window.mjs) line by line, and
 * loops. It types only while it is on screen and the tab is visible, and with
 * reduced motion it shows the whole transcript at once.
 */

type Command = { cmd: string; output: string[] };
const COMMANDS: Command[] = session.commands;

/** A whole line of "…" stands for output the transcript leaves out. */
const CUT = "…";

const TIMING = {
  start: 600, // before the first command, once the section is in view
  perChar: 35, // typing speed, ± jitter
  jitter: 20,
  enter: 300, // after a command is typed, as if Enter was pressed
  chunk: [60, 160], // between chunks of output
  between: 1500, // after a command's output
  restart: 4000, // after the last command, before the terminal clears
} as const;

/** What the terminal shows: one entry per command, typed so far and printed so far. */
type Entry = { cmd: string; typed: number; shown: number };

const full = (): Entry[] => COMMANDS.map((c) => ({ cmd: c.cmd, typed: c.cmd.length, shown: c.output.length }));

/* ---- colours ----------------------------------------------------------- */

const TOKEN =
  /(✓|\bPASS(?:ED)?\b|\bpassed\b|\bACCEPTED\b|\baccepted\b|CONTAINER-VERIFIED|(?<![\d.])1\.0(?![\d.]))|(✗|\bFAIL(?:ED)?\b|\bfailed\b|\bREJECTED\b|\brejected\b)|((?:\.{1,2}\/)?[\w.-]+(?:\/[\w.\-…]*)+|\b[\w.-]+\.(?:yaml|py|toml|json|log|md|sh)\b|\b\d+(?:\.\d+)?s\b|\[\s*\d+%\])|([┏┓┗┛┃━┡┩╇┳┯│─└┘┬┴┼├┤╭╮╰╯]+)/g;

function colour(line: string): ReactNode {
  if (line === CUT) return <span className="text-(--term-muted)">{line}</span>;
  const parts: ReactNode[] = [];
  let at = 0;
  for (const m of line.matchAll(TOKEN)) {
    if (m.index > at) parts.push(line.slice(at, m.index));
    const cls = m[1] ? "text-(--term-ok)" : m[2] ? "text-(--term-bad)" : m[3] ? "text-(--term-dim)" : "text-(--term-divider)";
    parts.push(
      <span key={m.index} className={cls}>
        {m[0]}
      </span>
    );
    at = m.index + m[0].length;
  }
  parts.push(line.slice(at));
  return parts;
}

/* ---- playback ------------------------------------------------------------ */

/** A clock that only runs while `playing` is true: sleeps stretch across pauses. */
function createClock(signal: AbortSignal) {
  let playing = false;
  let wake: (() => void)[] = [];
  const whenPlaying = () =>
    playing || signal.aborted ? Promise.resolve() : new Promise<void>((r) => wake.push(r));
  const release = () => {
    wake.forEach((w) => w());
    wake = [];
  };
  signal.addEventListener("abort", release);
  return {
    set(p: boolean) {
      playing = p;
      if (p) release();
    },
    /** Waits `ms` of playing time; rejects once the run is aborted. */
    async sleep(ms: number) {
      let left = ms;
      do {
        await whenPlaying();
        if (signal.aborted) throw signal.reason;
        const step = Math.min(left, 50);
        const t = performance.now();
        await new Promise((r) => setTimeout(r, step));
        if (signal.aborted) throw signal.reason;
        if (playing) left -= performance.now() - t;
      } while (left > 0);
    },
  };
}

const rand = (min: number, max: number) => min + Math.random() * (max - min);

const REDUCED = "(prefers-reduced-motion: reduce)";
const subscribeReduced = (cb: () => void) => {
  const mq = window.matchMedia(REDUCED);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const FULL = full();

export function RepoTerminal({
  replays = 0,
}: {
  /** Bumped to start the session again from the first command. */
  replays?: number;
}) {
  const [played, setPlayed] = useState<Entry[]>([]);
  // With reduced motion the whole transcript shows at once and nothing plays.
  const reduced = useSyncExternalStore(subscribeReduced, () => window.matchMedia(REDUCED).matches, () => false);
  const entries = reduced ? FULL : played;
  const [busy, setBusy] = useState(false); // typing or printing: the cursor stays solid
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const follow = useRef(true);
  const autoTop = useRef(0); // where the terminal last scrolled itself

  useEffect(() => {
    const root = rootRef.current;
    if (!root || reduced) return;

    const abort = new AbortController();
    const clock = createClock(abort.signal);

    let inView = false;
    const update = () => clock.set(inView && document.visibilityState === "visible");
    const io = new IntersectionObserver(
      ([e]) => {
        inView = e.isIntersecting;
        update();
      },
      { threshold: 0.15 }
    );
    io.observe(root);
    document.addEventListener("visibilitychange", update);

    const play = async () => {
      setPlayed([]);
      await clock.sleep(TIMING.start);
      for (;;) {
        for (const [i, { cmd, output }] of COMMANDS.entries()) {
          const set = (patch: Partial<Entry>) =>
            setPlayed((list) => list.map((e, j) => (j === i ? { ...e, ...patch } : e)));
          setPlayed((list) => [...list.slice(0, i), { cmd, typed: 0, shown: 0 }]);
          setBusy(true);
          for (let n = 1; n <= cmd.length; n++) {
            await clock.sleep(TIMING.perChar + rand(-TIMING.jitter, TIMING.jitter));
            set({ typed: n });
          }
          await clock.sleep(TIMING.enter);
          for (let shown = 0; shown < output.length; ) {
            shown = Math.min(output.length, shown + Math.ceil(rand(1, 5)));
            set({ shown });
            await clock.sleep(rand(...TIMING.chunk));
          }
          setBusy(false);
          await clock.sleep(i === COMMANDS.length - 1 ? TIMING.restart : TIMING.between);
        }
        setPlayed([]);
        follow.current = true;
      }
    };
    play().catch(() => {}); // aborted

    return () => {
      abort.abort();
      io.disconnect();
      document.removeEventListener("visibilitychange", update);
      setBusy(false);
    };
  }, [replays, reduced]);

  // Follow the newest line, unless the reader has scrolled up.
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el || !follow.current) return;
    el.scrollTop = el.scrollHeight;
    autoTop.current = el.scrollTop;
  }, [entries, busy]); // busy: the fresh prompt after a command is a line too

  const last = entries.at(-1);
  const typing = busy && !!last && last.typed < last.cmd.length;
  const cursor = (
    <span
      aria-hidden
      className={`ml-px inline-block h-[1.1em] w-[0.55em] translate-y-[0.2em] bg-(--term-accent) ${busy ? "" : "animate-[terminal-blink_1.1s_steps(1)_infinite]"}`}
    />
  );
  // Tessera's own prompt marker is pink (factory/ui.py).
  const prompt = <span className="font-bold text-(--term-accent) select-none">$ </span>;

  return (
    <div ref={rootRef} className="flex h-full min-h-0 flex-col">
      <div
        ref={scrollRef}
        onScroll={(e) => {
          // Only the reader's own scrolling decides whether to keep following.
          const el = e.currentTarget;
          if (Math.abs(el.scrollTop - autoTop.current) < 2) return;
          follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < 24;
        }}
        role="log"
        aria-live="off"
        aria-label="Terminal: a replayed Tessera session"
        className="terminal-text min-h-0 flex-1 overflow-auto px-4 pt-2 pb-3 whitespace-pre text-(--term-fg)"
      >
        {entries.map((e, i) => {
          const output = COMMANDS[i].output.slice(0, e.shown);
          const isLast = i === entries.length - 1;
          return (
            <Fragment key={i}>
              <div>
                {prompt}
                {e.cmd.slice(0, e.typed)}
                {isLast && typing && cursor}
              </div>
              {output.map((line, j) => (
                <div key={j}>{line === "" ? " " : colour(line)}</div>
              ))}
            </Fragment>
          );
        })}
        {/* A fresh prompt waits once a command has finished, as in a real shell. */}
        {!busy && (
          <div>
            {prompt}
            {cursor}
          </div>
        )}
      </div>
    </div>
  );
}

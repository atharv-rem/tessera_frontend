/* Homepage sections below the hero. Server components: every number comes from home-data.ts. */
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import { AnimatedCounter } from "@/components/arc/animated-counter/animated-counter";
import { CopyButton } from "@/components/arc/copy-button/copy-button";
import { maxRepairs as readMaxRepairs } from "@/app/dashboard/_lib/tessera";
import type { LogLine } from "@/app/dashboard/_lib/run-log";
import { claimsBand, closing, metricsBoard, rejectedCards, selfRepair, showcase, type Tile } from "./home-data";

/** Arc components read their tokens from .arc; keep the site's typefaces inside them. */
const arcFonts = {
  "--font-display": "var(--font-cal-sans), sans-serif",
  "--font-body": "var(--font-figtree), sans-serif",
} as CSSProperties;

const column = "page-column mx-auto w-full max-w-[1340px]";
const pad = "px-5 sm:px-10 lg:px-16";

function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="mb-3 font-mono text-[12px] font-medium tracking-[0.08em] text-neutral-500 uppercase">{children}</p>;
}

function Heading({ id, children }: { id: string; children: ReactNode }) {
  return (
    <h2 id={id} className="font-display text-[clamp(2rem,4.4vw,3.5rem)] leading-[1.02] tracking-[-0.01em] text-neutral-900">
      {children}
    </h2>
  );
}

const arrow = <span aria-hidden> →</span>;

const button =
  "inline-flex h-11 items-center justify-center rounded-xl px-5 text-[15px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2";

/* ---------------------------------------------------------- proof */

/** Squares, one per unit counted. Units that share a `group` (one task's planted bugs) sit together. */
function Tiles({ tiles }: { tiles: Tile[] }) {
  const groups: Tile[][] = [];
  for (const t of tiles) {
    const last = groups.at(-1);
    if (last && t.group && last[0].group === t.group) last.push(t);
    else groups.push([t]);
  }
  const grouped = tiles.some((t) => t.group);
  return (
    <div aria-hidden className={`flex flex-wrap ${grouped ? "gap-x-2 gap-y-1.5" : "gap-[3px]"}`}>
      {groups.map((g, i) => (
        <span key={i} className="flex flex-wrap gap-[3px]">
          {g.map((t, j) => (
            <span
              key={j}
              title={t.title}
              className={`block ${grouped ? "size-[9px]" : "size-[13px]"} ${
                t.ok ? "bg-neutral-900" : "bg-[repeating-linear-gradient(135deg,var(--color-neutral-300)_0_1px,transparent_1px_3px)] ring-1 ring-neutral-300 ring-inset"
              }`}
            />
          ))}
        </span>
      ))}
    </div>
  );
}

export function ProofNumbers() {
  const { headline, supporting } = metricsBoard();
  return (
    <section aria-label="Run results" className={`${column} relative z-10 border-b border-neutral-200 bg-white`}>
      {/* A 1px gap over a grey background draws the hairlines between cells. */}
      <ul
        data-arc-root
        // The theme script sets data-theme on it before hydration.
        suppressHydrationWarning
        className="arc grid grid-cols-1 gap-px bg-neutral-200 sm:grid-cols-2 lg:grid-cols-4"
        data-accent="neutral"
        style={arcFonts}
      >
        {headline.map((h) => {
          const pct = h.of ? Math.round((h.value / h.of) * 1000) / 10 : 0;
          return (
            <li key={h.key} className="bg-white">
              <Link
                href={h.href}
                aria-label={`${h.value} of ${h.of} ${h.label}`}
                className="group flex h-full flex-col px-5 py-7 transition-colors hover:bg-neutral-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-neutral-900 sm:px-8 sm:py-9"
              >
                <span className="flex items-center justify-between font-mono text-[11.5px] font-medium tracking-[0.08em] text-neutral-500 uppercase">
                  {h.eyebrow}
                  <span className="tabular-nums tracking-normal text-neutral-400 transition-colors group-hover:text-neutral-900">
                    {h.tag ?? `${pct}%`}
                  </span>
                </span>
                <span className="mt-5 flex items-baseline gap-2 font-display leading-none text-neutral-900">
                  <span className="text-[clamp(2.75rem,5vw,4.25rem)] [&_*]:[font-size:inherit]">
                    <AnimatedCounter value={h.value} animateOnView />
                  </span>
                  <span className="text-[clamp(1.25rem,2vw,1.75rem)] text-neutral-400">/ {h.of}</span>
                </span>
                <span className="mt-3 max-w-[32ch] text-[14px] leading-snug text-neutral-600">{h.label}</span>
                <span className="mt-auto pt-7">
                  <Tiles tiles={h.tiles} />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      <ul className="grid grid-cols-2 gap-px border-t border-neutral-200 bg-neutral-200 lg:grid-cols-4">
        {supporting.map((s) => (
          <li key={s.href} className="bg-neutral-50">
            <Link
              href={s.href}
              className="group flex h-full flex-col gap-1 px-5 py-5 transition-colors hover:bg-white focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-neutral-900 sm:flex-row sm:items-baseline sm:gap-3 sm:px-8"
            >
              <span className="font-mono text-[17px] font-medium tabular-nums text-neutral-900">{s.value}</span>
              <span className="text-[13px] leading-snug text-neutral-500 group-hover:text-neutral-700">{s.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ------------------------------------------------------- terminal */

function tone(l: LogLine) {
  switch (l.kind) {
    case "fail":
    case "rejected":
      return "text-[#ff8a80]";
    case "repair":
      return "text-[#ffd479]";
    case "pass":
      return "text-[#7ee2a8]";
    case "accepted":
      return "font-semibold text-[#7ee2a8]";
    default:
      return "text-neutral-300";
  }
}

function Terminal({ title, steps }: { title: string; steps: { line: LogLine; skipped: number }[] }) {
  return (
    <figure className="keep-palette overflow-hidden rounded-[18px] bg-[#111] ring-1 ring-black/10 shadow-[0_18px_40px_-20px_rgba(0,0,0,0.45)]">
      <figcaption className="flex items-center gap-2 border-b border-white/10 px-4 py-2.5 text-[12px] text-neutral-400">
        <span aria-hidden className="flex gap-1.5">
          <span className="size-2.5 rounded-full bg-white/15" />
          <span className="size-2.5 rounded-full bg-white/15" />
          <span className="size-2.5 rounded-full bg-white/15" />
        </span>
        <span className="ml-1 font-mono">{title}</span>
      </figcaption>
      <ol className="flex flex-col gap-1 p-4 font-mono text-[12.5px] leading-relaxed">
        {steps.map(({ line, skipped }) => (
          <li key={line.n}>
            {skipped > 0 && (
              <p className="py-1 text-neutral-500">
                ⋮ {skipped} more line{skipped === 1 ? "" : "s"}
              </p>
            )}
            <Link
              href={`/dashboard/log#L${line.n}`}
              className="group grid grid-cols-[3ch_1fr] gap-3 rounded focus-visible:outline-2 focus-visible:outline-white"
              aria-label={`run.log line ${line.n}: ${line.text.trim()}`}
            >
              <span className="text-right text-neutral-600 tabular-nums group-hover:text-neutral-300">{line.n}</span>
              <span className={`break-words whitespace-pre-wrap ${tone(line)}`}>{line.text.trim()}</span>
            </Link>
          </li>
        ))}
      </ol>
    </figure>
  );
}

export function SelfRepair() {
  const { repaired, accepted, stories } = selfRepair();
  const maxRepairs = readMaxRepairs();
  return (
    <section aria-labelledby="repair-title" className={`${column} ${pad} border-b border-neutral-200 bg-white py-20 sm:py-28`}>
      <div className="grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        <div>
          <Eyebrow>Self-repair</Eyebrow>
          <Heading id="repair-title">It fixes its own mistakes</Heading>
          <p className="mt-8 font-display text-[clamp(3.5rem,8vw,6rem)] leading-none text-neutral-900">
            {repaired} <span className="text-neutral-400">of {accepted}</span>
          </p>
          <p className="mt-3 max-w-[40ch] text-[17px] leading-snug text-neutral-900">
            accepted tasks failed a check on the first try and were sent back for an automatic repair before they were accepted.
          </p>
          <p className="mt-6 max-w-[48ch] text-[15px] leading-relaxed text-neutral-600">
            When a check fails, the pipeline sends the exact error back to the model that wrote the task
            {maxRepairs ? `, up to ${maxRepairs} times` : ""}, then runs every check again from the start. A task that
            still fails is rejected. These lines are quoted from the run&apos;s log; click one to see it in place.
          </p>
          <Link
            href="/dashboard/log?filter=repairs"
            className="mt-6 inline-block text-[14px] font-medium text-neutral-900 underline decoration-neutral-300 underline-offset-[3px] hover:decoration-neutral-900"
          >
            See every repair in the run log{arrow}
          </Link>
        </div>
        <div className="flex min-w-0 flex-col gap-5">
          {stories.map((s) => (
            <Terminal key={s.task} title={`run.log · ${s.short}`} steps={s.steps} />
          ))}
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------- rejected */

export function ThrownAway() {
  const cards = rejectedCards();
  return (
    <section aria-labelledby="rejected-title" className={`${column} ${pad} border-b border-neutral-200 bg-(--band) py-20 sm:py-28`}>
      <Eyebrow>Rejected automatically</Eyebrow>
      <Heading id="rejected-title">What we threw away</Heading>
      <p className="mt-5 max-w-[60ch] text-[17px] leading-snug text-neutral-700">
        A filter that never rejects anything proves nothing. In this run {cards.length} candidates were thrown out,
        each by the check that caught the problem.
      </p>
      <ul className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => (
          <li key={c.short} className="min-w-0">
            <Link
              href={`/dashboard/tasks/${c.short}`}
              prefetch
              className="group flex h-full flex-col gap-3 rounded-[18px] bg-white p-4 ring-1 ring-black/10 shadow-[0_1px_2px_rgba(0,0,0,0.05),0_8px_24px_-12px_rgba(0,0,0,0.18)] transition-shadow hover:shadow-[0_1px_2px_rgba(0,0,0,0.05),0_18px_40px_-16px_rgba(0,0,0,0.3)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
            >
              <span className="flex items-center justify-between gap-2">
                <span className="font-mono text-[12px] font-medium text-neutral-500">{c.short}</span>
                <span className="rounded-full border border-neutral-300 px-2 py-0.5 text-[11.5px] font-medium text-neutral-700">
                  Stopped at {c.reason.gate}
                </span>
              </span>
              <span className="text-[16px] leading-snug font-semibold tracking-[-0.01em] text-neutral-900">{c.title}</span>
              <span className="flex-1 rounded-xl bg-neutral-100 p-3 text-[13.5px] leading-snug text-neutral-700">
                {c.reason.text}
              </span>
              <span className="text-[13px] font-medium text-neutral-900 underline decoration-neutral-300 underline-offset-[3px] group-hover:decoration-neutral-900">
                Open {c.short} and its evidence{arrow}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* --------------------------------------------------- inside one task */

function Panel({ step, title, note, href, linkLabel, children }: { step: string; title: string; note: string; href: string; linkLabel: string; children: ReactNode }) {
  return (
    <article className="flex min-w-0 flex-col gap-3 rounded-[18px] bg-white p-3 ring-1 ring-black/10 shadow-[0_1px_2px_rgba(0,0,0,0.05),0_8px_24px_-12px_rgba(0,0,0,0.18)]">
      <header className="flex items-center gap-2.5 px-1 pt-1">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-neutral-900 font-mono text-[12px] font-semibold text-white">
          {step}
        </span>
        <span className="min-w-0">
          <h3 className="truncate font-mono text-[13.5px] font-semibold text-neutral-900">{title}</h3>
          <p className="text-[12.5px] text-neutral-500">{note}</p>
        </span>
      </header>
      <div className="min-w-0 flex-1">{children}</div>
      <Link
        href={href}
        className="rounded-lg px-1 pb-1 text-[13px] font-medium text-neutral-900 underline decoration-neutral-300 underline-offset-[3px] hover:decoration-neutral-900 focus-visible:outline-2 focus-visible:outline-neutral-900"
      >
        {linkLabel}
        {arrow}
      </Link>
    </article>
  );
}

const md = {
  p: ({ children }: { children?: ReactNode }) => <p className="mt-2 first:mt-0">{children}</p>,
  ul: ({ children }: { children?: ReactNode }) => <ul className="mt-2">{children}</ul>,
  li: ({ children }: { children?: ReactNode }) => <li>{children}</li>,
  code: ({ children }: { children?: ReactNode }) => (
    <code className="rounded bg-black/[0.06] px-1 py-px font-mono text-[0.9em]">{children}</code>
  ),
};

export function InsideOneTask() {
  const s = showcase();
  const base = `/dashboard/tasks/${s.short}`;
  const passed = s.gates.filter((g) => g.status === "passed");
  return (
    <section aria-labelledby="inside-title" className={`${column} ${pad} border-b border-neutral-200 bg-white py-20 sm:py-28`}>
      <Eyebrow>Inside one task · {s.short}</Eyebrow>
      <Heading id="inside-title">{s.title}</Heading>
      <p className="mt-5 max-w-[62ch] text-[17px] leading-snug text-neutral-700">
        What the agent reads, the test that grades one requirement, and every check the task passed before it was
        accepted. All three are excerpts of the files in its package.
      </p>
      <div className="mt-10 grid gap-4 lg:grid-cols-3">
        <Panel step="1" title="instruction.md" note="The only file the agent sees" href={`${base}#instruction`} linkLabel="Read the full instruction">
          <div className="rounded-xl bg-neutral-100 p-3 text-[13.5px] leading-relaxed text-neutral-800">
            <ReactMarkdown components={md}>{s.instruction.problem}</ReactMarkdown>
            <div className="mt-3 border-t border-black/10 pt-3">
              <ReactMarkdown components={md}>{s.instruction.ac.replace(/^- /, "")}</ReactMarkdown>
            </div>
          </div>
        </Panel>
        <Panel
          step="2"
          title={s.test.file.split("/").pop()!}
          note={`One of ${s.test.testsForAc} test${s.test.testsForAc === 1 ? "" : "s"} tagged with this requirement`}
          href={`${base}#tests`}
          linkLabel="Read every test"
        >
          <pre className="max-h-[360px] overflow-auto rounded-xl bg-neutral-100 p-3 font-mono text-[12px] leading-relaxed text-neutral-800">
            <code>
              {s.test.code}
              {s.test.more > 0 ? `\n    # … ${s.test.more} more lines` : ""}
            </code>
          </pre>
        </Panel>
        <Panel
          step="3"
          title="Checks"
          note={`${passed.length} of ${s.gates.length} recorded checks passed`}
          href={`${base}#gates`}
          linkLabel="See what each check recorded"
        >
          <ul className="flex flex-wrap gap-1.5">
            {s.gates.map((g) => (
              <li
                key={g.key}
                className={`flex items-center gap-1.5 rounded-lg px-2 py-1 text-[12.5px] ${g.status === "passed" ? "bg-neutral-100 text-neutral-800" : "border border-dashed border-neutral-300 text-neutral-500"}`}
              >
                <span aria-hidden className={g.status === "passed" ? "text-emerald-600 dark:text-emerald-400" : "text-neutral-400"}>
                  {g.status === "passed" ? "✓" : g.status === "failed" ? "✗" : "–"}
                </span>
                {g.label}
                <span className="sr-only">: {g.status.replace("_", " ")}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------- claims */

export function ClaimsBand() {
  const { total, allOk, examples } = claimsBand();
  const show = (v: unknown) => (v == null ? "could not recompute" : typeof v === "boolean" ? (v ? "yes" : "no") : String(v));
  return (
    <section aria-labelledby="claims-title" className={`${column} ${pad} border-b border-neutral-200 bg-(--band) py-20 sm:py-28`}>
      <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        <div>
          <Eyebrow>Claims audit</Eyebrow>
          <Heading id="claims-title">Don&apos;t trust us, check</Heading>
          <p className="mt-6 max-w-[44ch] text-[17px] leading-snug text-neutral-700">
            {allOk ? "All" : "Not all"} {total} headline claims are recomputed from the evidence files every time this
            site is built.{allOk ? " If one stopped matching, the audit page would say so." : " The audit page lists the mismatch."}
          </p>
          <Link
            href="/dashboard/claims"
            className={`${button} mt-8 bg-neutral-900 text-white hover:bg-neutral-700 focus-visible:outline-neutral-900`}
          >
            Open the claims audit
          </Link>
        </div>
        <ul className="flex min-w-0 flex-col gap-3">
          {examples.map((c) => (
            <li key={c.id} className="grid gap-2 rounded-[18px] bg-white p-4 ring-1 ring-black/10 sm:grid-cols-[1fr_auto] sm:items-center">
              <span className="min-w-0">
                <span className="block text-[15px] font-semibold tracking-[-0.01em] text-neutral-900">{c.claim}</span>
                <span className="mt-0.5 block text-[12.5px] break-words text-neutral-500">Recomputed from {c.from}</span>
              </span>
              <span className="flex items-center gap-3 text-[14px] tabular-nums">
                <span className="text-neutral-500">
                  stated <span className="font-medium text-neutral-900">{show(c.stated)}</span>
                </span>
                <span className="text-neutral-500">
                  found <span className="font-medium text-neutral-900">{show(c.recomputed)}</span>
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[12px] font-medium ${c.ok ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20 dark:bg-emerald-400/10 dark:text-emerald-300 dark:ring-emerald-400/25" : "bg-red-50 text-red-700 ring-1 ring-red-600/20 dark:bg-red-400/10 dark:text-red-300 dark:ring-red-400/25"}`}
                >
                  {c.ok ? "Matches" : "Mismatch"}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* --------------------------------------------------- closing + footer */

export function Closing() {
  const { command, repo, license, event } = closing();
  return (
    <>
      <section aria-labelledby="closing-title" className={`${column} ${pad} bg-white py-20 sm:py-28`}>
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <Eyebrow>Run it yourself</Eyebrow>
            <Heading id="closing-title">Every task, every check, every file</Heading>
            <p className="mt-6 max-w-[46ch] text-[17px] leading-snug text-neutral-700">
              The dashboard has all of it: each candidate, the check that stopped it, the mutants, the model calls and
              the full log. Or check the accepted tasks on your own machine with one command.
            </p>
            <div className="mt-8 flex flex-wrap gap-2.5">
              <Link href="/dashboard" className={`${button} bg-neutral-900 text-white hover:bg-neutral-700 focus-visible:outline-neutral-900`}>
                Explore the full run
              </Link>
              {repo && (
                <a
                  href={repo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${button} border border-neutral-300 bg-white text-neutral-900 hover:bg-neutral-100 focus-visible:outline-neutral-900`}
                >
                  Tessera on GitHub<span className="sr-only"> (opens in a new tab)</span>
                </a>
              )}
            </div>
          </div>
          {command && (
            <figure className="keep-palette arc min-w-0 self-start overflow-hidden rounded-[18px] bg-[#111] ring-1 ring-black/10" data-accent="neutral" data-theme="dark" style={arcFonts}>
              <figcaption className="flex items-center justify-between gap-3 border-b border-white/10 py-2 pr-2 pl-4 text-[12px] text-neutral-400">
                <span>
                  One-command check · from the{" "}
                  <Link href="/dashboard/reproduce" className="text-neutral-200 underline decoration-white/30 underline-offset-[3px] hover:decoration-white">
                    Reproduce page
                  </Link>
                </span>
                <CopyButton value={command} label="Copy command" variant="plain" />
              </figcaption>
              <pre className="overflow-x-auto p-4 font-mono whitespace-pre-wrap break-words text-[12.5px] leading-relaxed text-neutral-200">
                <code>{command}</code>
              </pre>
            </figure>
          )}
        </div>
      </section>
      <footer className={`${column} ${pad} flex flex-col gap-3 border-t border-neutral-200 bg-white py-8 text-[13px] text-neutral-500 sm:flex-row sm:items-center sm:justify-between`}>
        <p>{event ?? "Tessera"}</p>
        <p className="flex flex-wrap gap-x-4 gap-y-1">
          {repo && (
            <a href={repo} target="_blank" rel="noopener noreferrer" className="underline decoration-neutral-300 underline-offset-[3px] hover:text-neutral-900">
              GitHub<span className="sr-only"> (opens in a new tab)</span>
            </a>
          )}
          {license && <span>{license} licence</span>}
          <Link href="/dashboard" className="underline decoration-neutral-300 underline-offset-[3px] hover:text-neutral-900">
            Dashboard
          </Link>
        </p>
      </footer>
    </>
  );
}

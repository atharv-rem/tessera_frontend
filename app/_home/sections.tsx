/* Homepage sections below the hero. Server components: every number comes from home-data.ts. */
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import { AnimatedCounter } from "@/components/arc/animated-counter/animated-counter";
import { CopyButton } from "@/components/arc/copy-button/copy-button";
import { maxRepairs as readMaxRepairs, runMeta } from "@/app/dashboard/_lib/tessera";
import type { LogLine } from "@/app/dashboard/_lib/run-log";
import { claimsBand, closing, proofNumbers, rejectedCards, selfRepair, showcase } from "./home-data";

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

/* ------------------------------------------------------------ hero */

/** One plain sentence and the two main links. `onImage` styles it for the hero artwork. */
export function HeroIntro({ onImage, className = "" }: { onImage?: boolean; className?: string }) {
  const meta = runMeta();
  const task = showcase().short;
  return (
    <div
      className={`flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between ${
        onImage ? "rounded-2xl bg-black/35 p-4 text-white ring-1 ring-white/15 backdrop-blur-md sm:pl-6" : "text-neutral-900"
      } ${className}`}
    >
      <p className={`max-w-[62ch] text-[15px] leading-snug sm:text-[16px] ${onImage ? "text-white/90" : "text-neutral-700"}`}>
        Tessera writes new coding tasks for AI agents from a real open-source repo ({meta.repo} {meta.tag}), then
        runs each one through a chain of automatic checks and keeps only the tasks that pass all of them.
      </p>
      <div className="flex shrink-0 gap-2.5">
        <Link
          href="/dashboard"
          className={`${button} ${onImage ? "bg-white text-neutral-900 hover:bg-white/85 focus-visible:outline-white" : "bg-neutral-900 text-white hover:bg-neutral-700 focus-visible:outline-neutral-900"}`}
        >
          See the run
        </Link>
        <Link
          href={`/dashboard/tasks/${task}`}
          prefetch
          className={`${button} ${onImage ? "border border-white/30 bg-white/15 text-white hover:bg-white/25 focus-visible:outline-white" : "border border-neutral-300 bg-white text-neutral-900 hover:bg-neutral-100 focus-visible:outline-neutral-900"}`}
        >
          Read a task
        </Link>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------- proof */

export function ProofNumbers() {
  const meta = runMeta();
  const proof = proofNumbers();
  return (
    <section aria-labelledby="proof-title" className={`${column} border-b border-neutral-200 bg-white`}>
      {/* On phones the intro sits here instead of on the artwork. */}
      <HeroIntro className={`${pad} pt-8 sm:hidden`} />
      <h2 id="proof-title" className={`${pad} pt-8 text-[13px] text-neutral-500 sm:pt-10`}>
        One complete run, <span className="font-mono text-neutral-700">{meta.runId}</span>. Every number below
        is read from its evidence files when this site is built.
      </h2>
      {/* A 1px gap over a grey background draws the lines between cells. */}
      <ul className="arc mt-6 grid grid-cols-2 gap-px border-t border-neutral-200 bg-neutral-200 sm:grid-cols-3 xl:grid-cols-6" data-accent="neutral" style={arcFonts}>
        {proof.map((p) => (
          <li key={p.href + p.label} className="bg-white">
            <Link
              href={p.href}
              className={`group flex h-full flex-col gap-2 px-5 py-7 transition-colors hover:bg-neutral-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-neutral-900 sm:px-8 xl:px-6`}
            >
              <span className="text-[clamp(1.6rem,3vw,2.1rem)] leading-none [&_*]:[font-size:inherit]">
                <AnimatedCounter value={p.value} prefix={p.prefix} suffix={p.suffix} decimals={p.decimals} animateOnView />
              </span>
              <span className="text-[13.5px] leading-snug text-neutral-600">{p.label}</span>
              <span className="mt-auto pt-1 text-[12.5px] font-medium text-neutral-900 underline decoration-neutral-300 underline-offset-[3px] group-hover:decoration-neutral-900">
                {p.hrefLabel}
                {arrow}
              </span>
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
    <figure className="overflow-hidden rounded-[18px] bg-[#111] ring-1 ring-black/10 shadow-[0_18px_40px_-20px_rgba(0,0,0,0.45)]">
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
    <section aria-labelledby="rejected-title" className={`${column} ${pad} border-b border-neutral-200 bg-[#fafafa] py-20 sm:py-28`}>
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
                <span aria-hidden className={g.status === "passed" ? "text-emerald-600" : "text-neutral-400"}>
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
    <section aria-labelledby="claims-title" className={`${column} ${pad} border-b border-neutral-200 bg-[#fafafa] py-20 sm:py-28`}>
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
                  className={`rounded-full px-2 py-0.5 text-[12px] font-medium ${c.ok ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20" : "bg-red-50 text-red-700 ring-1 ring-red-600/20"}`}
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
            <figure className="arc min-w-0 self-start overflow-hidden rounded-[18px] bg-[#111] ring-1 ring-black/10" data-accent="neutral" data-theme="dark" style={arcFonts}>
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

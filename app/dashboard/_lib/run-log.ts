/**
 * Reads evidence/runs/batch3/run.log, the pipeline's console output for the run.
 * Server only. Nothing is typed by hand: every line, repair and count here is
 * found in the file.
 *
 * The log was captured from an 80-column terminal, so long lines are wrapped
 * onto the next line. The wrapped part starts at column 0, where a real new
 * line would be indented or follow a blank line. `logLines()` joins the parts
 * back together and keeps the file's line number of the first part.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { shortId } from "./tessera";

const LOG = join(process.cwd(), "data", "tessera", "evidence", "runs", "batch3", "run.log");
const WIDTH = 80;

export type LogKind = "accepted" | "rejected" | "repair" | "fail" | "pass" | "heading";

export type LogLine = {
  /** 1-based line number in run.log of the first wrapped part. */
  n: number;
  /** Line number of the last wrapped part (same as n if it was not wrapped). */
  end: number;
  text: string;
  kind: LogKind | null;
  /** Full task id this line belongs to, or null (run setup and the summary). */
  task: string | null;
  /** The "── Candidate k/12: task_…" line that opens a task's section. */
  opensTask: boolean;
};

let cached: LogLine[] | null = null;

const chars = (s: string) => [...s].length;

function kindOf(text: string): LogKind | null {
  const t = text.trim();
  if (/^✓ Task \S+ ACCEPTED/.test(t)) return "accepted";
  if (/^✗ Task \S+ REJECTED/.test(t)) return "rejected";
  if (/^Executing repair #\d+/.test(t)) return "repair";
  if (t.startsWith("✗")) return "fail";
  if (t.startsWith("✓")) return "pass";
  if (/^── Candidate \d+\/\d+:/.test(t)) return "heading";
  return null;
}

export function logLines(): LogLine[] {
  if (cached) return cached;
  const raw = readFileSync(LOG, "utf8").replace(/\r\n/g, "\n").replace(/\n$/, "").split("\n");

  // 1. Join wrapped parts.
  const joined: { n: number; end: number; text: string }[] = [];
  raw.forEach((line, i) => {
    const prev = joined.at(-1);
    const firstWord = line.split(" ")[0];
    const continues =
      prev &&
      prev.end === i && // the previous raw line, not one further back
      raw[i - 1].trim() !== "" &&
      line !== "" &&
      !/^\s/.test(line) &&
      chars(raw[i - 1]) + 1 + chars(firstWord) > WIDTH;
    if (continues) {
      // A wrap at a space leaves the space on the first part; a wrap at exactly
      // 80 columns drops it.
      prev.text += raw[i - 1].endsWith(" ") ? line : ` ${line}`;
      prev.end = i + 1;
    } else {
      joined.push({ n: i + 1, end: i + 1, text: line });
    }
  });

  // 2. Assign each line to the task whose section it is in.
  let task: string | null = null;
  cached = joined.map((l) => {
    const t = l.text.trim();
    const planning = /^Planning (task_\w+):/.exec(t)?.[1];
    const candidate = /^── Candidate \d+\/\d+: (task_\w+)/.exec(t)?.[1];
    if (planning) task = planning;
    if (candidate) task = candidate;
    // The distinctness check and the summary are about the whole run.
    if (/^\d+\. /.test(t) || /Tessera Summary \(/.test(t)) task = null;
    return { ...l, text: l.text.trimEnd(), kind: kindOf(l.text), task, opensTask: Boolean(candidate) };
  });
  return cached;
}

/* ------------------------------------------------------------ repairs */

export type Repair = {
  /** 1, 2, … as the log numbers them. */
  number: number;
  /** The check that failed, as the log names it: "G5 (Traceability)", "Precheck_shape". */
  after: string;
  /** Gate code at the start of `after`: "G5", "G6", "Precheck_shape". */
  gate: string;
  /** The repair line itself. */
  line: LogLine;
  /** The ✗ / "Survivors:" lines just before the repair, quoted from the log. Empty if the log records none. */
  failure: LogLine[];
  /** "Edit synthesis note" lines right after the repair. */
  notes: LogLine[];
};

/** Every "Executing repair #N after X failure..." line for a task, with what led to it. */
export function repairsFor(task: string): Repair[] {
  const lines = logLines().filter((l) => l.task === task);
  const out: Repair[] = [];
  lines.forEach((l, i) => {
    const m = /Executing repair #(\d+) after (.+?) failure/.exec(l.text);
    if (!m) return;
    // Look back to the previous attempt's start for the failure that caused this repair.
    const failure: LogLine[] = [];
    for (let j = i - 1; j >= 0; j--) {
      const t = lines[j].text.trim();
      if (lines[j].kind === "repair" || t.startsWith("Generating Task:")) break;
      if (lines[j].kind === "fail" || t.startsWith("Survivors:")) failure.unshift(lines[j]);
    }
    const notes: LogLine[] = [];
    for (let j = i + 1; j < lines.length && lines[j].text.trim().startsWith("Edit synthesis note"); j++) notes.push(lines[j]);
    out.push({ number: Number(m[1]), after: m[2], gate: m[2].split(" ")[0], line: l, failure, notes });
  });
  return out;
}

/* ------------------------------------------------------------ summary */

export type LogTaskSummary = { task: string; accepted: boolean; repairs: number; shape: string };

/** The "Detailed Gate / Mutant Operators Summary" block at the end of the log. */
export function logTaskSummary(): LogTaskSummary[] {
  const lines = logLines();
  const start = lines.findIndex((l) => l.text.startsWith("Detailed Gate / Mutant Operators Summary"));
  if (start < 0) return [];
  return lines
    .slice(start + 1)
    .map((l) => /^\s*(task_\w+): accepted=(True|False) repairs=(\d+) shape=(\S+)/.exec(l.text))
    .filter((m): m is RegExpExecArray => Boolean(m))
    .map((m) => ({ task: m[1], accepted: m[2] === "True", repairs: Number(m[3]), shape: m[4] }));
}

/* ------------------------------------------------- self-repair examples */

export type RepairStory = {
  task: string;
  short: string;
  /** Lines to show, in order, with a count of lines skipped before each one. */
  steps: { line: LogLine; skipped: number }[];
};

/**
 * Accepted tasks whose first attempt failed a check and passed it after a
 * repair: the ✗ line, the repair line, the ✓ line for the same check, and the
 * ACCEPTED line, all quoted from the log.
 */
export function repairStories(): RepairStory[] {
  const all = logLines();
  return logTaskSummary()
    .filter((t) => t.accepted && t.repairs > 0)
    .flatMap((t) => {
      const lines = all.filter((l) => l.task === t.task);
      const r = repairsFor(t.task)[0];
      if (!r || !r.failure.some((f) => f.kind === "fail")) return [];
      const at = lines.indexOf(r.line);
      const passed = lines.slice(at + 1).find((l) => l.kind === "pass" && l.text.trim().startsWith(`✓ ${r.gate} passed`));
      const accepted = lines.find((l) => l.kind === "accepted");
      if (!passed || !accepted) return [];
      const picked = [...r.failure.filter((f) => f.kind === "fail"), r.line, passed, accepted];
      const index = (l: LogLine) => all.indexOf(l);
      return [
        {
          task: t.task,
          short: shortId(t.task),
          steps: picked.map((line, i) => ({
            line,
            // Non-blank lines left out between this one and the one before it.
            skipped: i === 0 ? 0 : all.slice(index(picked[i - 1]) + 1, index(line)).filter((l) => l.text.trim()).length,
          })),
        },
      ];
    });
}

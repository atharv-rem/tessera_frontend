/**
 * Everything the homepage shows about the run, computed at build time from
 * data/tessera/. Nothing here is typed by hand except which task and which
 * requirement to feature (SHOWCASE), and the build fails if those are missing.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { claims } from "@/app/dashboard/_lib/claims";
import { plainReason } from "@/app/dashboard/_lib/reasons";
import { logTaskSummary, repairStories } from "@/app/dashboard/_lib/run-log";
import { candidates, ledger, oneCommand, runMeta, taskDetail, tesseraRepoUrl } from "@/app/dashboard/_lib/tessera";

/** The task and requirement the "Inside one task" section features. */
const SHOWCASE = { task: "task_003", ac: "AC2" } as const;

const read = (rel: string) => readFileSync(join(process.cwd(), "data", "tessera", rel), "utf8").replace(/\r\n/g, "\n");

export type Proof = { value: number; prefix?: string; suffix?: string; decimals?: number; label: string; href: string; hrefLabel: string };

/** The counter puts its suffix in an inline-block, which drops ordinary leading spaces. */
const nb = (s: string) => s.replace(/ /g, "\u00a0");

export function proofNumbers(): Proof[] {
  const all = candidates();
  const accepted = all.filter((c) => c.status === "accepted");
  const killed = accepted.reduce((n, c) => n + (c.mutants?.killed ?? 0), 0);
  const mutants = accepted.reduce((n, c) => n + (c.mutants?.total ?? 0), 0);
  const harborOk = accepted.filter((c) => c.harbor?.nop === 0 && c.harbor?.oracle === 1).length;
  const solved = accepted.filter((c) => c.g7?.reward === 1 && c.g7.attempts === 1).length;
  const cost = ledger().total_cost_usd;
  const wall = runMeta().wallTimeS;
  return [
    { value: accepted.length, suffix: nb(` / ${all.length}`), label: "candidate tasks accepted", href: "/dashboard/candidates", hrefLabel: "See every candidate" },
    { value: killed, suffix: nb(` / ${mutants}`), label: "planted bugs caught by the tests", href: "/dashboard/mutations", hrefLabel: "Open the mutation explorer" },
    { value: harborOk, suffix: nb(` / ${accepted.length}`), label: "pass Harbor: nop 0.0, oracle 1.0", href: "/dashboard/reproduce", hrefLabel: "Check it yourself" },
    { value: solved, suffix: nb(` / ${accepted.length}`), label: "solved blind on the first try", href: "/dashboard/accepted", hrefLabel: "See the accepted tasks" },
    { value: Number(cost.toFixed(2)), prefix: "$", decimals: 2, label: `for the whole run (est. $${cost.toFixed(4)})`, href: "/dashboard/cost", hrefLabel: "See cost by model" },
    { value: Math.floor(wall / 60), suffix: nb(` min ${Math.round(wall % 60)} s`), label: "wall time, start to finish", href: "/dashboard/timeline", hrefLabel: "See the run timeline" },
  ];
}

/** One square per unit counted: a task, or a planted bug. `ok` fills it in. */
export type Tile = { ok: boolean; title: string; group?: string };

export type Headline = {
  key: string;
  eyebrow: string;
  value: number;
  of: number;
  /** Small note beside the eyebrow. Defaults to the percentage. */
  tag?: string;
  label: string;
  href: string;
  tiles: Tile[];
};

/** The homepage metrics board: four headline numbers, each drawn as tiles, and four supporting figures. */
export function metricsBoard() {
  const all = candidates();
  const accepted = all.filter((c) => c.status === "accepted");
  const harborOk = (c: (typeof all)[number]) => c.harbor?.nop === 0 && c.harbor?.oracle === 1;
  const blind = (c: (typeof all)[number]) => c.g7?.reward === 1 && c.g7.attempts === 1;
  const mutantTiles: Tile[] = accepted.flatMap((c) => {
    const m = c.mutants ?? { killed: 0, total: 0 };
    return Array.from({ length: m.total }, (_, i) => ({
      ok: i < m.killed,
      group: c.short,
      title: `${c.short}: ${m.killed} of ${m.total} planted bugs caught`,
    }));
  });

  const headline: Headline[] = [
    {
      key: "accepted",
      eyebrow: "Accepted",
      value: accepted.length,
      of: all.length,
      tag: `${all.length - accepted.length} rejected`,
      label: `candidate tasks passed every check. The other ${all.length - accepted.length} were thrown away automatically.`,
      href: "/dashboard/candidates",
      tiles: all.map((c) => ({ ok: c.status === "accepted", title: `${c.short} · ${c.title} · ${c.status}` })),
    },
    {
      key: "mutants",
      eyebrow: "Mutation score",
      value: mutantTiles.filter((t) => t.ok).length,
      of: mutantTiles.length,
      label: "planted bugs caught by the generated tests.",
      href: "/dashboard/mutations",
      tiles: mutantTiles,
    },
    {
      key: "harbor",
      eyebrow: "Harbor",
      value: accepted.filter(harborOk).length,
      of: accepted.length,
      label: "score 0.0 with no answer and 1.0 with the reference answer.",
      href: "/dashboard/reproduce",
      tiles: accepted.map((c) => ({
        ok: harborOk(c),
        title: `${c.short}: nop ${c.harbor?.nop ?? "–"}, oracle ${c.harbor?.oracle ?? "–"}`,
      })),
    },
    {
      key: "blind",
      eyebrow: "Solved blind",
      value: accepted.filter(blind).length,
      of: accepted.length,
      label: "solved by a separate model on the first try, from the instruction alone.",
      href: "/dashboard/accepted",
      tiles: accepted.map((c) => ({
        ok: blind(c),
        title: `${c.short}: reward ${c.g7?.reward ?? "–"} in ${c.g7?.attempts ?? "–"} attempt(s)`,
      })),
    },
  ];

  const repair = selfRepair();
  const claimList = claims();
  const cost = ledger().total_cost_usd;
  const wall = runMeta().wallTimeS;
  const supporting = [
    { value: `$${cost.toFixed(2)}`, label: "model cost for the whole run", href: "/dashboard/cost" },
    { value: `${Math.floor(wall / 60)}m ${Math.round(wall % 60)}s`, label: "wall time, start to finish", href: "/dashboard/timeline" },
    { value: `${repair.repaired} / ${repair.accepted}`, label: "accepted tasks repaired themselves", href: "/dashboard/log?filter=repairs" },
    {
      value: `${claimList.filter((c) => c.ok).length} / ${claimList.length}`,
      label: "headline claims match the evidence",
      href: "/dashboard/claims",
    },
  ];

  return { headline, supporting };
}

export function selfRepair() {
  const accepted = logTaskSummary().filter((t) => t.accepted);
  return {
    repaired: accepted.filter((t) => t.repairs > 0).length,
    accepted: accepted.length,
    stories: repairStories().slice(0, 2),
  };
}

export function rejectedCards() {
  return candidates()
    .filter((c) => c.status === "rejected")
    .map((c) => ({ short: c.short, title: c.title, reason: plainReason(c)! }));
}

export function showcase() {
  const t = taskDetail(SHOWCASE.task);
  if (!t || t.candidate.status !== "accepted") throw new Error(`Homepage showcase: ${SHOWCASE.task} is not an accepted task`);
  const md = t.instruction!.markdown;
  const title = /^#\s+(.+)$/m.exec(md)?.[1] ?? t.candidate.title;
  // First paragraph under "## Problem Description".
  const problem = /^##\s+Problem Description\s*\n+([\s\S]*?)\n\s*\n/m.exec(md)?.[1]?.trim();
  const ac = new RegExp(`^- \\*\\*${SHOWCASE.ac}\\*\\*:.*$`, "m").exec(md)?.[0];
  const row = t.acceptance.find((a) => a.id === SHOWCASE.ac);
  const testName = row?.tests[0];
  const file = t.tests.find((f) => testName && f.contents.includes(`def ${testName}(`));
  if (!problem || !ac || !testName || !file) throw new Error(`Homepage showcase: could not find ${SHOWCASE.ac} and its test in ${SHOWCASE.task}`);

  // The test function: its "# AC" tag, the def line, and its body up to the next blank-line gap before a top-level line.
  const lines = file.contents.split("\n");
  const def = lines.findIndex((l) => l.startsWith(`def ${testName}(`));
  let end = def + 1;
  while (end < lines.length && (lines[end] === "" || /^\s/.test(lines[end]))) end++;
  while (end > def && lines[end - 1].trim() === "") end--;
  const MAX = 16;
  const body = lines.slice(def - 1, end);
  return {
    short: t.candidate.short,
    title,
    instruction: { problem, ac },
    test: {
      file: file.name,
      name: testName,
      code: body.slice(0, MAX).join("\n"),
      more: Math.max(0, body.length - MAX),
      testsForAc: row!.tests.length,
    },
    gates: t.candidate.gates.map((g) => ({ key: g.key, label: g.label, status: g.status })),
  };
}

export function claimsBand() {
  const list = claims();
  const pick = ["mutants", "g7", "regressions", "repaired"];
  return {
    total: list.length,
    allOk: list.every((c) => c.ok),
    examples: pick.map((id) => list.find((c) => c.id === id)!).filter(Boolean),
  };
}

export function closing() {
  const license = /^license\s*=\s*\{\s*text\s*=\s*"([^"]+)"/m.exec(read("pyproject.toml"))?.[1] ?? null;
  // "<b>Innodata Frontier AI Hackathon 2026 · Track 1</b>" in the README header.
  const event = /<b>([^<]*Hackathon[^<]*)<\/b>/.exec(read("README.md"))?.[1] ?? null;
  return { command: oneCommand(), repo: tesseraRepoUrl(), license, event };
}

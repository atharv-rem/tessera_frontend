/**
 * Markdown twins of every page, served to AI agents by Dualmark
 * (app/md/[...path]/route.ts). Each one is built from the same data as its
 * HTML page, so the numbers always match.
 */
import { isValidElement, type ReactNode } from "react";
import { END_STATES, PHASES, STEPS } from "@/app/_pipeline/steps";
import { claims } from "@/app/dashboard/_lib/claims";
import {
  GATE_LABEL,
  GATE_ORDER,
  candidates,
  checkDocs,
  coveragePlans,
  distinctness,
  evidenceTree,
  funnel,
  gateConfig,
  ledger,
  modelRoles,
  oneCommand,
  replayRun,
  runMeta,
  shortId,
  summary,
  taskDetail,
  tesseraRepoUrl,
  verifyRuns,
  type Candidate,
  type EvidenceNode,
  type GateKey,
} from "@/app/dashboard/_lib/tessera";
import { claimsBand, proofNumbers, rejectedCards, selfRepair, showcase, verifiedTasks } from "@/app/_home/home-data";
import { logLines } from "@/app/dashboard/_lib/run-log";
import { timeline } from "@/app/dashboard/_lib/timeline";
import { mutationRows } from "@/app/dashboard/_lib/tessera";
import { whenToUse } from "./agent-text";
import { SITE_URL, STATIC_TWINS, mdPath } from "./dualmark";

/* ------------------------------------------------------------ helpers */

const cell = (v: unknown) => String(v ?? "").replace(/\|/g, "\\|").replace(/\n+/g, " ");

function table(head: string[], rows: unknown[][]): string {
  return [
    `| ${head.map(cell).join(" | ")} |`,
    `| ${head.map(() => "---").join(" | ")} |`,
    ...rows.map((r) => `| ${r.map(cell).join(" | ")} |`),
  ].join("\n");
}

const doc = (...blocks: (string | null | false | undefined)[]) =>
  blocks.filter(Boolean).join("\n\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const gateName = (key: GateKey | null) => (key ? GATE_LABEL[key] ?? key : "None");
const reward = (n: number | null | undefined) => (n == null ? "none" : n.toFixed(1));
const seconds = (s: number) => {
  const m = Math.floor(s / 60);
  return m ? `${m} min ${Math.round(s % 60)} s` : `${Math.round(s)} s`;
};
const taskLink = (c: Candidate) => `[${c.short}](/dashboard/tasks/${c.short}.md)`;

/** Plain text from JSX. Function components (the pipeline's inline `<C>`) become inline code. */
function nodeText(node: ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(nodeText).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) {
    const inner = nodeText(node.props.children);
    return typeof node.type === "function" || node.type === "code" ? `\`${inner}\`` : inner;
  }
  return "";
}
const squash = (s: string) => s.replace(/\s+/g, " ").trim();

function candidateTable(list: Candidate[]): string {
  return table(
    ["Task", "Title", "Status", "Module", "Behaviour axis", "Files", "Repairs", "Stopped at", "Mutants caught", "Harbor nop / oracle", "Blind solve"],
    list.map((c) => [
      taskLink(c),
      c.title,
      c.status,
      c.module,
      c.axis,
      c.filesChanged.length,
      c.repairs,
      gateName(c.firstFailingGate),
      c.mutants ? `${c.mutants.killed} / ${c.mutants.total}` : "not run",
      c.harbor ? `${reward(c.harbor.nop)} / ${reward(c.harbor.oracle)}` : "not run",
      c.g7 ? (c.g7.reward === 1 ? `Solved (${plural(c.g7.attempts, "attempt")})` : `Reward ${reward(c.g7.reward)}`) : "not run",
    ])
  );
}

/* -------------------------------------------------------------- pages */

function home(): string {
  const steps = PHASES.map((p) => {
    const items = STEPS.filter((s) => s.phase === p.id).map((s) => {
      const label = s.code ? `${s.code}: ${s.title}` : s.title;
      const model = s.model ? ` (model: \`${s.model}\`)` : "";
      return `- **${label}** -- ${s.question} ${squash(nodeText(s.detail))}${model}`;
    });
    return `### ${p.name}${p.note ? `\n\n${p.note}.` : ""}\n\n${items.join("\n")}`;
  });
  const repair = selfRepair();
  const claimSet = claimsBand();
  const show = showcase();
  const fence = "```";
  return doc(
    "# Tessera: verified coding tasks for AI agents",
    "> Hand-written benchmarks are slow to make and leak into training data. Tessera generates fresh tasks from real repos and proves every one valid.",
    `- Dashboard: [/dashboard](/dashboard.md)\n- Source: ${tesseraRepoUrl() || "https://github.com/AthulRm18/Tessera"}`,
    "## One run, in numbers",
    proofNumbers()
      .map((p) => `- **${p.prefix ?? ""}${p.decimals ? p.value.toFixed(p.decimals) : p.value}${p.suffix ?? ""}** ${p.label} ([${p.hrefLabel}](${mdPath(p.href)}))`)
      .join("\n"),
    "## It fixes its own mistakes",
    `${repair.repaired} of ${repair.accepted} accepted tasks were repaired automatically before acceptance. [Every repair in the run log](/dashboard/log.md).`,
    "## What we threw away",
    "A filter that never rejects anything proves nothing.",
    rejectedCards()
      .map((c) => `- [${c.short}](/dashboard/tasks/${c.short}.md): ${c.title}. Stopped at ${c.reason.gate}. ${c.note}`)
      .join("\n"),
    "## Inside one verified task",
    "What the agent sees, how its work is graded, and the proof it ships with.",
    verifiedTasks()
      .map((t) => `- [${t.short}](/dashboard/tasks/${t.short}.md): ${t.title}. ${t.passed} of ${t.total} checks passed.`)
      .join("\n"),
    `From ${show.short}:`,
    `${show.title}. From instruction.md, the only file the agent sees:\n\n> ${show.instruction.problem}\n>\n> ${show.instruction.ac}`,
    `A test tagged with this requirement (${show.test.file}):\n\n${fence}python\n${show.test.code}\n${fence}`,
    `Checks: ${show.gates.map((g) => `${g.label} (${g.status.replace("_", " ")})`).join(", ")}.`,
    "## Computed from evidence, not written by hand",
    `${claimSet.matched} of ${claimSet.total} headline claims match the files: [Claims audit](/dashboard/claims.md).`,
    "## How it works",
    ...steps,
    "### Outcome",
    `- **${END_STATES.accepted.title}** -- ${END_STATES.accepted.detail}\n- **${END_STATES.rejected.title}** -- ${END_STATES.rejected.detail}`
  );
}

function overview(): string {
  const meta = runMeta();
  const all = candidates();
  const accepted = all.filter((c) => c.status === "accepted");
  const rejected = all.filter((c) => c.status === "rejected");
  const killed = accepted.reduce((n, c) => n + (c.mutants?.killed ?? 0), 0);
  const mutants = accepted.reduce((n, c) => n + (c.mutants?.total ?? 0), 0);
  const harborOk = accepted.filter((c) => c.harbor?.nop === 0 && c.harbor?.oracle === 1).length;
  const solved = accepted.filter((c) => c.g7?.reward === 1).length;
  const cost = ledger().total_cost_usd;

  return doc(
    "# Tessera dashboard: Overview",
    "One run of the Tessera pipeline: every candidate task it wrote, and the ones that survived every check.",
    `- Run: \`${meta.runId}\`\n- Target: ${meta.repo} ${meta.tag} @ \`${meta.commit}\`\n- Wall time: ${seconds(meta.wallTimeS)}`,
    "## Key numbers",
    table(
      ["Metric", "Value", "Context"],
      [
        ["Accepted", `${accepted.length} of ${all.length}`, `${rejected.length} candidates rejected`],
        ["Mutants caught", `${killed} of ${mutants}`, `${mutants ? ((killed / mutants) * 100).toFixed(1) : "0"}% across accepted tasks`],
        ["Harbor checks", `${harborOk} of ${accepted.length}`, "nop 0.0 and oracle 1.0"],
        ["Blind solve", `${solved} of ${accepted.length}`, "Solved from instruction.md alone"],
        ["Cost", `$${cost.toFixed(4)}`, "estimated"],
      ]
    ),
    "## Funnel",
    table(["Stage", "Candidates left"], funnel().map((s) => [s.label, s.value])),
    "## Accepted tasks",
    accepted.length ? accepted.map((c) => `- ${taskLink(c)}: ${c.title} (${c.module})`).join("\n") : "No candidate passed every check in this run.",
    "## Rejected tasks",
    rejected.length
      ? rejected.map((c) => `- ${taskLink(c)}: ${c.title} (stopped at ${gateName(c.firstFailingGate)})`).join("\n")
      : "Every candidate passed every check in this run."
  );
}

function candidatesPage(status?: Candidate["status"]): string {
  const list = candidates().filter((c) => !status || c.status === status);
  const title = status === "accepted" ? "Accepted" : status === "rejected" ? "Rejected" : "Candidates";
  const lede =
    status === "accepted"
      ? `The ${list.length} tasks that passed every check. Each one ships as a Harbor package in samples/.`
      : status === "rejected"
        ? `Tessera rejects tasks automatically. These are the ${list.length} it rejected in this run.`
        : `All ${list.length} tasks the pipeline wrote in this run, accepted or not.`;
  const reasons =
    status === "rejected"
      ? list
          .map(
            (c) =>
              `## ${c.short}: ${c.title}\n\n- Stopped at: ${gateName(c.firstFailingGate)}\n- Reason: ${(c.reason ?? "No reason recorded").trim()}\n- Repairs tried: ${c.repairs}\n- Details: ${taskLink(c)}`
          )
          .join("\n\n")
      : null;
  return doc(`# Tessera dashboard: ${title}`, lede, list.length ? candidateTable(list) : "None in this run.", reasons);
}

function gateThreshold(key: GateKey): string | null {
  const g = gateConfig();
  switch (key) {
    case "Precheck_base_ratio":
      return `At least ${g.base_fail_ratio_min} of the feature tests fail on unchanged Click, with at least ${g.fail_to_pass_min_count} fail-to-pass tests. Below ${g.base_fail_ratio_repair_min} the task is rejected at once.`;
    case "G4":
      return `${g.determinism_runs} runs with identical results.`;
    case "G6":
      return `At least ${Math.round(g.mutation_kill_threshold * 100)}% of mutants caught.`;
    case "G7_solver":
      return `${g.solver_attempts} attempts.`;
    default:
      return null;
  }
}

function gates(): string {
  const all = candidates();
  const docs = checkDocs();
  const docRow = (key: GateKey) => {
    const prefix = key.startsWith("Precheck") ? "**Prechecks**" : key.startsWith("Harbor") ? "**Harbor**" : `**${key.split("_")[0]}**`;
    return docs.find((r) => r.name.startsWith(prefix));
  };
  const counts = GATE_ORDER.map((key) => {
    const st = all.map((c) => c.gates.find((g) => g.key === key)?.status);
    return {
      key,
      passed: st.filter((s) => s === "passed").length,
      failed: st.filter((s) => s === "failed").length,
      notRun: st.filter((s) => s === "not_run").length,
    };
  });
  return doc(
    "# Tessera dashboard: Checks",
    `Every candidate goes through these checks in order, cheapest first, and stops at the first failure. Counts are across all ${all.length} candidates.`,
    table(["Gate", "Passed", "Rejected", "Not run"], counts.map((c) => [GATE_LABEL[c.key], c.passed, c.failed, c.notRun])),
    "## Each gate",
    counts
      .map((c) => {
        const d = docRow(c.key);
        const limit = gateThreshold(c.key);
        return [
          `### ${GATE_LABEL[c.key]}`,
          d ? `- What it proves: ${d.proves}\n- How it checks: ${d.how}` : null,
          limit ? `- Threshold (config.yaml): ${limit}` : null,
        ]
          .filter(Boolean)
          .join("\n\n");
      })
      .join("\n\n"),
    "_Descriptions come from docs/TECHNICAL_EXPLANATION.md, section 5._"
  );
}

function variety(): string {
  const { matrix } = distinctness();
  const tasks = Object.keys(matrix);
  const all = candidates();
  const byId = new Map(all.map((c) => [c.id, c]));
  const axes = [...new Set(all.filter((c) => c.status === "accepted").map((c) => c.axis))];
  return doc(
    "# Tessera dashboard: Variety",
    "The accepted tasks have to differ from each other: different behaviour, different code, and tests that only one solution can pass.",
    "## Distinctness",
    "Rows are test suites, columns are solutions. `pass` means the row's tests pass with the column's solution.",
    table(
      ["Tests \\ solution", ...tasks.map(shortId)],
      tasks.map((row) => [shortId(row), ...tasks.map((col) => (matrix[row][col] ? "pass" : "fail"))])
    ),
    "## Behaviour axes",
    axes.map((a) => `- ${a}`).join("\n"),
    "## Coverage plan",
    table(
      ["Task", "Module", "Behaviour axis", "Partner", "Title", "Outcome"],
      coveragePlans().map((p) => {
        const c = byId.get(p.plan_id);
        return [
          shortId(p.plan_id),
          p.module.replace(/^src\/click\//, ""),
          p.behaviour_axis,
          p.interaction_partner ? p.interaction_partner.replace(/^src\/click\//, "") : "None",
          p.title,
          !c ? "Not run" : c.status === "accepted" ? "Accepted" : `Rejected at ${gateName(c.firstFailingGate)}`,
        ];
      })
    )
  );
}

function claimsPage(): string {
  const list = claims();
  const bad = list.filter((c) => !c.ok);
  const show = (v: unknown) => (v == null ? "Could not recompute" : typeof v === "boolean" ? (v ? "Yes" : "No") : String(v));
  return doc(
    "# Tessera dashboard: Claims audit",
    "Every headline number in the README, recomputed from the evidence files when this site was built.",
    bad.length
      ? `**${plural(bad.length, "claim")} do not match the files:** ${bad.map((c) => c.claim).join(", ")}`
      : `**All ${list.length} claims match the files.**`,
    table(
      ["Claim", "Stated", "Recomputed", "Match", "Recomputed from", "Source"],
      list.map((c) => [c.claim, show(c.stated), show(c.recomputed), c.ok ? "yes" : "NO", c.from, c.source])
    )
  );
}

function cost(): string {
  const l = ledger();
  const s = summary();
  const byModel = new Map<string, { calls: number; cache: number; input: number; output: number; cost: number }>();
  for (const e of l.entries) {
    const m = byModel.get(e.model) ?? { calls: 0, cache: 0, input: 0, output: 0, cost: 0 };
    m.calls += 1;
    m.cache += e.cache_hit ? 1 : 0;
    m.input += e.input_tokens;
    m.output += e.output_tokens;
    m.cost += e.cost_usd;
    byModel.set(e.model, m);
  }
  return doc(
    "# Tessera dashboard: Cost & models",
    "What the run cost, from the pipeline's call ledger. Costs are estimates from public prices.",
    table(
      ["Metric", "Value"],
      [
        ["Model calls", `${l.total_calls} (${l.cache_hits} served from cache)`],
        ["Input tokens", l.total_input_tokens],
        ["Output tokens", l.total_output_tokens],
        ["Cost", `$${l.total_cost_usd.toFixed(4)} estimated`],
        ["Wall time", `${Math.round(s.wall_time_s)} s`],
      ]
    ),
    "## By model",
    table(
      ["Model", "Calls", "Cache hits", "Input tokens", "Output tokens", "Total tokens", "Cost (USD)"],
      [...byModel.entries()]
        .sort((a, b) => b[1].calls - a[1].calls)
        .map(([model, m]) => [model, m.calls, m.cache, m.input, m.output, m.input + m.output, m.cost.toFixed(4)])
    ),
    "## Model roles",
    table(["Role", "What it does", "Model"], modelRoles().map((r) => [r.role, r.does, `\`${r.model}\``])),
    "_Roles come from docs/MODELS.md, section 1._"
  );
}

function mutationsPage(): string {
  const rows = mutationRows();
  const killed = rows.reduce((n, r) => n + r.mutants.filter((m) => m.killed).length, 0);
  const total = rows.reduce((n, r) => n + r.mutants.length, 0);
  return doc(
    "# Tessera dashboard: Planted bugs",
    "G6 plants small bugs (mutants) in each accepted task's reference solution and runs the feature tests against each one. A mutant is caught when the tests fail on it.",
    `**${killed} of ${total} mutants caught** (${total ? ((killed / total) * 100).toFixed(1) : 0}%).`,
    ...rows.map(
      (r) =>
        `## ${r.short}: ${r.title}\n\n${r.mutants.filter((m) => m.killed).length} of ${r.mutants.length} caught (threshold ${r.threshold}).\n\n` +
        table(
          ["Mutant", "Operator", "File", "Before", "After", "Result", "Return code"],
          r.mutants.map((m) => [m.id, m.operator, m.file, `\`${m.before}\``, `\`${m.after}\``, m.killed ? "caught" : "survived", m.rc ?? ""])
        )
    ),
    "_The evidence does not record line numbers or which test caught each mutant._"
  );
}

function timelinePage(): string {
  const t = timeline();
  return doc(
    "# Tessera dashboard: Run timeline",
    `Wall time ${seconds(t.wallTimeS)}. The candidates' own times add up to ${seconds(t.taskTimeS)}; the evidence files do not break down the rest.`,
    "## Candidates, in run order",
    table(
      ["#", "Task", "Outcome", "Wall time (s)", "Repairs", "Tokens", "Est. cost (USD)"],
      t.tasks.map((c) => [c.order, `[${c.short}](/dashboard/tasks/${c.short}.md)`, c.outcomeText, c.wallTimeS, c.repairs, c.tokens, c.costUsd.toFixed(4)])
    ),
    "## Model calls, in order",
    "ledger.json has no field that ties a call to a task, so the calls are one ordered sequence.",
    table(
      ["#", "Model", "Duration (s)", "Input tokens", "Output tokens", "Cost (USD)", "Cache hit"],
      t.calls.map((c) => [c.order, c.model, c.durationS, c.inputTokens, c.outputTokens, c.costUsd.toFixed(6), c.cacheHit ? "yes" : "no"])
    ),
    t.totalsMatch
      ? `Totals: ${t.inputTokens} input and ${t.outputTokens} output tokens, $${t.costUsd.toFixed(4)}. They match ledger.json and run_summary.json.`
      : "**The call totals do not match ledger.json or run_summary.json.**"
  );
}

function logPage(): string {
  const fence = "```";
  return doc(
    "# Tessera dashboard: Run log",
    "evidence/runs/batch3/run.log, the pipeline's console output. Lines the 80-column terminal wrapped are joined; each number is the line in run.log where it starts.",
    `${fence}text\n${logLines().map((l) => `${String(l.n).padStart(4)}  ${l.text}`).join("\n")}\n${fence}`
  );
}

function tree(nodes: EvidenceNode[], depth = 0): string {
  return nodes
    .map((n) => `${"  ".repeat(depth)}- ${n.name}${n.children ? "/\n" + tree(n.children, depth + 1) : ""}`)
    .join("\n");
}

function reproduce(): string {
  const repo = tesseraRepoUrl();
  const ev = evidenceTree();
  return doc(
    "# Tessera dashboard: Reproduce",
    "Check every accepted task yourself, from a fresh clone, with only Linux (or WSL2) and Docker.",
    "## One-command check",
    "```bash\n" + oneCommand() + "\n```",
    "## Verification history",
    table(
      ["When", "Commit", "Result", "Pipeline tests passed", "nop / oracle passed", "Duration", "Log"],
      verifyRuns().map((r) => [
        r.timeLogged ? r.at : `${r.at.slice(0, 10)} (time not logged)`,
        r.commit ?? "unknown",
        r.exitCode === 0 || r.exitCode === null ? "Verified" : `Failed (exit ${r.exitCode})`,
        r.testsPassed ?? "?",
        `${r.nopPassed} / 5, ${r.oraclePassed} / 5`,
        r.durationS ? seconds(r.durationS) : "",
        r.file,
      ])
    ),
    "## Honesty notes",
    repo
      ? `- [MANUAL_STEPS.md](${repo}/blob/main/MANUAL_STEPS.md): every manual step, including the archived Batch 2 task_012 test edit\n- [docs/LIMITATIONS.md](${repo}/blob/main/docs/LIMITATIONS.md): what Tessera does not prove`
      : null,
    `## Evidence folder\n\nevidence/ at Tessera commit \`${ev.commit}\`:`,
    tree(ev.tree)
  );
}

function terminalPage(): string {
  const run = replayRun();
  return doc(
    "# Tessera dashboard: Terminal",
    "The one-command check from the Tessera README, with the output it printed in a recorded run, step by step. On the HTML page the output is replayed: nothing runs in the browser.",
    `Recorded run: \`${run.file}\`${run.commit ? `, commit \`${run.commit}\`` : ""}${run.timeLogged ? `, ${run.at}` : ""}${run.totalS ? `, ${seconds(run.totalS)}` : ""}${run.exitCode != null ? `, EXIT=${run.exitCode}` : ""}.`,
    "## The command\n\n```bash\n" + oneCommand() + "\n```",
    ...run.steps.map((s, i) =>
      [
        `## ${i + 1}. ${s.title}${s.durationS != null ? ` (${seconds(s.durationS)})` : ""}`,
        s.output.length ? "```text\n" + s.output.join("\n") + "\n```" : "No output.",
      ].join("\n\n")
    )
  );
}

function task(short: string): string {
  const t = taskDetail(short);
  if (!t) return doc(`# Task not found: ${short}`);
  const c = t.candidate;
  const accepted = c.status === "accepted";
  return doc(
    `# ${c.title}`,
    [
      `- Task: \`${c.id}\``,
      `- Status: ${c.status}`,
      `- Module: ${c.module}`,
      `- Behaviour axis: ${c.axis}`,
      c.partner ? `- Interaction partner: ${c.partner}` : null,
      `- Files changed: ${c.filesChanged.join(", ") || "none"}`,
      `- Repairs: ${c.repairs}`,
    ]
      .filter(Boolean)
      .join("\n"),
    !accepted ? `**Stopped at ${gateName(c.firstFailingGate)}:** ${c.reason ?? "no reason recorded"}` : null,
    "## Gates",
    table(["Gate", "Result"], c.gates.map((g) => [g.label, g.status.replace("_", " ")])),
    c.mutants ? `Mutation testing (G6): ${c.mutants.killed} of ${c.mutants.total} mutants caught.` : null,
    c.harbor ? `Harbor: nop reward ${reward(c.harbor.nop)} (must be 0.0), oracle reward ${reward(c.harbor.oracle)} (must be 1.0).` : null,
    c.g7
      ? `Blind solve (G7): reward ${reward(c.g7.reward)}, fail-to-pass ${c.g7.f2pPassed} / ${c.g7.f2pTotal}, ${plural(c.g7.regressions, "regression failure")}, ${plural(c.g7.attempts, "attempt")}.`
      : null,
    t.instruction
      ? `## ${t.instruction.label}\n\n${accepted ? "The only file the agent under test sees." : "Rejected tasks are never packaged, so there is no instruction.md."}\n\n${t.instruction.markdown.trim()}`
      : null,
    t.acceptance.length
      ? "## Requirements and their tests\n\n" +
          table(["Requirement", "Text", "Tests"], t.acceptance.map((a) => [a.id, a.text, a.tests.join(", ") || "none"]))
      : null,
    t.f2pCount != null ? `Fail-to-pass tests: ${t.f2pCount}. Pass-to-pass tests: ${t.p2pCount}.` : null,
    t.mutations.length
      ? "## Mutants\n\n" + table(["Mutant", "Change", "Caught"], t.mutations.map((m) => [m.id, m.desc, m.killed ? "yes" : "no"]))
      : null,
    t.patch ? "## Reference patch\n\n````diff\n" + t.patch.trimEnd() + "\n````" : null,
    t.tests.length ? "## Feature tests\n\n" + t.tests.map((f) => `### ${f.name}\n\n\`\`\`\`python\n${f.contents.trimEnd()}\n\`\`\`\``).join("\n\n") : null
  );
}

/* ------------------------------------------------------------ exports */

const RENDER: Record<(typeof STATIC_TWINS)[number]["path"], () => string> = {
  "/": home,
  "/dashboard": overview,
  "/dashboard/candidates": () => candidatesPage(),
  "/dashboard/accepted": () => candidatesPage("accepted"),
  "/dashboard/rejected": () => candidatesPage("rejected"),
  "/dashboard/gates": gates,
  "/dashboard/variety": variety,
  "/dashboard/claims": claimsPage,
  "/dashboard/mutations": mutationsPage,
  "/dashboard/timeline": timelinePage,
  "/dashboard/log": logPage,
  "/dashboard/cost": cost,
  "/dashboard/reproduce": reproduce,
  "/dashboard/terminal": terminalPage,
};

export const staticPages = STATIC_TWINS.map((p) => ({ pattern: p.path, render: RENDER[p.path] }));

export const parameterizedRoutes = [
  {
    pattern: "/dashboard/tasks/[id]",
    getStaticPaths: () => candidates().map((c) => ({ params: { id: c.short } })),
    render: ({ params }: { params: Record<string, string> }) => task(params.id),
  },
];

export function llmsTxt() {
  const all = candidates();
  return {
    brandName: "Tessera",
    description:
      "Tessera generates fresh coding tasks for AI agents from real repos and proves every one valid. This dashboard shows one pipeline run and the evidence behind it.",
    sections: [
      whenToUse(SITE_URL),
      {
        title: "Pages",
        links: STATIC_TWINS.map((p) => ({ title: p.title, href: `${SITE_URL}${mdPath(p.path)}`, description: p.description })),
      },
      {
        title: "Tasks",
        links: all.map((c) => ({
          title: `${c.short}: ${c.title}`,
          href: `${SITE_URL}/dashboard/tasks/${c.short}.md`,
          description: c.status === "accepted" ? "Accepted" : `Rejected at ${gateName(c.firstFailingGate)}`,
        })),
      },
    ],
  };
}

"use client";

/* The Tessera menu (factory/ui.py in the Tessera repo), which the one-command check opens when a
   person is watching (`docker run -it`). Same entries, prompts and layout; it reads the same
   committed files, gathered at build time by _lib/tessera-menu.ts. Commands that run something
   show the output the clean-container check recorded for them; nothing runs here. */

import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { outputTone } from "@/components/shell-highlight";
import { cn } from "@/lib/utils";
import type { MenuData, MenuFile, MenuRejected, MenuSample, MenuTask, RecordedOutput } from "../_lib/menu-types";

/* ui.py's palette, with the light colours swapped for the page's own in light mode. */
const C = {
  accent: "text-[#d81b60] dark:text-[#FF3D7F]",
  accentSoft: "text-[#c2185b] dark:text-[#FF8AB0]",
  accentBorder: "border-[#d81b60] dark:border-[#FF3D7F]",
  divider: "border-[#ecc6d4] dark:border-[#5C2A3E]",
  tint: "text-pink-700 dark:text-[#F8E0E8]",
  fg: "text-[var(--foreground)]",
  gray: "text-[var(--text-muted)]",
  muted: "text-[var(--text-muted)] opacity-70",
  ok: "text-emerald-700 dark:text-[#87d787]",
  bad: "text-rose-600 dark:text-[#ff5f57]",
  warn: "text-amber-700 dark:text-[#e0af68]",
  userBg: "bg-[var(--surface-muted)]",
  addBg: "bg-emerald-500/12 dark:bg-[#12301d]",
  delBg: "bg-rose-500/12 dark:bg-[#3a1820]",
};

/* ------------------------------------------------------------- actions */

type Recorded = keyof MenuData["recorded"];
type Action = {
  key: string;
  slash: string;
  label: string;
  needs: string;
  args: string[];
  confirm?: string;
  program?: string;
  askCount?: boolean;
  /** Where its output comes from on this page. */
  output: Recorded | "report" | "live" | "browser";
};

const MAX_NEW_TASKS = 10;

function buildActions(samplesDir: string): Action[] {
  return [
    { key: "1", slash: "/setup", label: "Check my setup", needs: "", args: ["doctor"], output: "doctor" },
    { key: "2", slash: "/results", label: "View recorded results", needs: "", args: ["report"], output: "report" },
    { key: "3", slash: "/samples", label: "Browse sample tasks", needs: "", args: [], output: "browser" },
    { key: "4", slash: "/rejected", label: "Browse rejected tasks", needs: "", args: [], output: "browser" },
    { key: "5", slash: "/tests", label: "Run Tessera's own tests", needs: "", args: ["tests/", "-q"], program: "pytest", output: "pytest" },
    {
      key: "6",
      slash: "/verify",
      label: "Verify samples (nop / oracle)",
      needs: "Docker, Harbor",
      args: ["verify", samplesDir],
      confirm: "Runs every sample in clean Docker containers. The recorded clean-container check took about 8 minutes for all 5.",
      output: "verify",
    },
    {
      key: "7",
      slash: "/replay",
      label: "Replay task_001 offline ($0)",
      needs: "Docker, Harbor",
      args: ["run", "-n", "1", "--replay", "-o", "jobs/demo_replay"],
      confirm: "Runs the full gate sequence for task_001 from the bundled LLM cache. No API key or cost.",
      output: "replay",
    },
    {
      key: "8",
      slash: "/generate",
      label: "Generate new tasks (live)",
      needs: "API key, Docker, Harbor",
      args: ["run", "-n", "1", "-o", "jobs/ui_batch"],
      confirm:
        "Calls your LLM provider with the key in .env, so it costs money: our 5-task batch cost about $0.98 and took 45 minutes. Check the key first with /setup or `uv run tessera doctor --live`.",
      askCount: true,
      output: "live",
    },
  ];
}

function findAction(actions: Action[], choice: string) {
  const exact = actions.find((a) => [a.key, a.slash, a.slash.slice(1)].includes(choice));
  if (exact) return exact;
  if (choice.startsWith("/") && choice.length > 1) {
    const matches = actions.filter((a) => a.slash.startsWith(choice));
    if (matches.length === 1) return matches[0];
  }
  return undefined;
}

const commandText = (a: Action) => `uv run ${a.program ?? "tessera"} ${a.args.join(" ")}`;

function withTaskCount(a: Action, n: number): Action {
  const args = [...a.args];
  args[args.indexOf("-n") + 1] = String(n);
  return { ...a, args };
}

/** cli.py's timestamped_dir: a new `-o` folder for every run. The container's clock is UTC. */
function withFreshOutput(a: Action): Action {
  const i = a.args.indexOf("-o");
  if (i === -1) return a;
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  const stamp = `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}-${p(d.getUTCHours())}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())}`;
  const args = [...a.args];
  args[i + 1] = `${args[i + 1].replace(/_\d{8}-\d{6}$/, "")}_${stamp}`;
  return { ...a, args };
}

/* --------------------------------------------------------------- parts */

function Rule() {
  return <div aria-hidden="true" className="flex h-5 items-center"><div className="w-full border-t border-[var(--border)]" /></div>;
}

function ToolLine({ name, arg, color = C.accent }: { name: string; arg: string; color?: string }) {
  return (
    <div className="whitespace-pre-wrap [overflow-wrap:anywhere]">
      <span className={color}>⏺ </span>
      <span className={C.fg}>{name}</span>
      <span className={C.muted}>(</span>
      <span className={C.tint}>{arg}</span>
      <span className={C.muted}>)</span>
    </div>
  );
}

function ResultLine({ message, ok }: { message: string; ok?: boolean }) {
  const color = ok == null ? C.gray : ok ? C.ok : C.bad;
  return (
    <div className="whitespace-pre-wrap [overflow-wrap:anywhere]">
      <span className={C.muted}>{"  ⎿  "}</span>
      <span className={color}>
        {ok == null ? "" : ok ? "✓ " : "✗ "}
        {message}
      </span>
    </div>
  );
}

function UserMessage({ text }: { text: string }) {
  return (
    <div className={cn("whitespace-pre font-medium", C.userBg)}>
      <span className={C.muted}>{"> "}</span>
      <span className={C.fg}>{text}</span>
    </div>
  );
}

const LOGO_HALF = ["      ██", " ▄▄▄  ██", "█████   ", " ▀▀▀    ", "    ▄██ ", " ▄█████ ", "█████▀  ", "▀▀▀   ██", "      ██"];
const LOGO_TILE_ROWS = [0, 1, 7, 8];

function Logo() {
  return (
    <div aria-hidden="true" className="mx-auto w-max whitespace-pre leading-none">
      {LOGO_HALF.map((half, row) => (
        <div key={row}>
          {[...(half + [...half].reverse().join(""))].map((ch, col) => (
            <span key={col} className={LOGO_TILE_ROWS.includes(row) && col >= 6 && col < 10 ? C.accent : C.fg}>
              {ch}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

function Panel({ title, children, className }: { title: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("relative mt-3 mb-1 rounded-lg border", C.accentBorder, className)}>
      <span className="absolute -top-2.5 left-2 bg-[var(--surface)] px-1 leading-5">{title}</span>
      {children}
    </div>
  );
}

function Header({ data }: { data: MenuData }) {
  const l = data.latest;
  return (
    <Panel
      title={
        <>
          <span className={cn("font-bold", C.accent)}>Tessera</span>
          {data.version ? <span className={C.gray}> v{data.version}</span> : null}
        </>
      }
      className="px-2 py-4"
    >
      <div className={cn("grid gap-3 sm:grid-cols-[10fr_11fr] sm:gap-0 sm:divide-x", "divide-[#ecc6d4] dark:divide-[#5C2A3E]")}>
        <div className="grid content-center gap-1 px-2 text-center">
          <Logo />
          <div className="mt-3" aria-label="Tessera" />
          <div className={C.accentSoft}>Every task earns its place.</div>
          <div className={C.gray}>Verified coding tasks for AI agents</div>
        </div>
        <div className={cn("border-t px-3 pt-3 sm:border-t-0 sm:pt-0", C.divider)}>
          <div className={cn("font-bold", C.accentSoft)}>Start here</div>
          <div><span className={C.accent}>1  </span>Check your setup</div>
          <div><span className={C.accent}>2  </span>View recorded results</div>
          <div>
            <span className={C.accent}>3  </span>Browse the {data.samples.length} sample tasks<span className={C.gray}> · no Docker</span>
          </div>
          <div className={cn("my-2 border-t", C.divider)} />
          <div className={cn("font-bold", C.accentSoft)}>Latest run</div>
          {l ? (
            <div>
              <span className={C.ok}>{l.accepted} of {l.targeted}</span> tasks accepted · <span className={C.bad}>{l.rejected}</span> rejected
            </div>
          ) : (
            <div className={C.gray}>No recorded runs yet.</div>
          )}
        </div>
      </div>
    </Panel>
  );
}

/** A clickable line that answers the prompt it belongs to. Only the newest list is live. */
function Pick({ live, onPick, children }: { live: boolean; onPick: () => void; children: React.ReactNode }) {
  if (!live) return <div className="whitespace-pre">{children}</div>;
  return (
    <button
      type="button"
      onClick={onPick}
      className="block w-full cursor-pointer whitespace-pre rounded-sm text-left hover:bg-[var(--surface-muted)] focus-visible:outline-2 focus-visible:-outline-offset-2"
    >
      {children}
    </button>
  );
}

function MenuList({ actions, live, pick }: { actions: Action[]; live: boolean; pick: (v: string) => void }) {
  return (
    <div>
      {actions.map((a) => (
        <Pick key={a.key} live={live} onPick={() => pick(a.key)}>
          <span className={C.accentSoft}>{`  ${a.slash.padEnd(11)}`}</span>
          <span className={C.accent}>{`${a.key}  `}</span>
          <span className={C.fg}>{a.label.padEnd(32)}</span>
          <span className={C.gray}>{a.needs ? `needs ${a.needs}` : ""}</span>
        </Pick>
      ))}
      <Pick live={live} onPick={() => pick("q")}>
        <span className={C.accentSoft}>{`  ${"/quit".padEnd(11)}`}</span>
        <span className={C.accent}>q  </span>
        <span className={C.fg}>Quit</span>
      </Pick>
    </div>
  );
}

function TaskChecks({ task }: { task: MenuTask }) {
  const accepted = Boolean(task.accepted);
  return (
    <div className="whitespace-pre">
      <div>
        <span className={accepted ? C.ok : C.bad}>⏺ </span>
        <span className={C.fg}>Checks</span>
        <span className={C.muted}>(</span>
        <span className={C.tint}>{task.name}</span>
        <span className={C.muted}>)</span>
        <span className={accepted ? C.ok : C.bad}>{accepted ? "  accepted" : "  rejected"}</span>
        {task.difficulty ? <span className={C.gray}> · {task.difficulty}</span> : null}
      </div>
      {task.gates.map((g, i) => (
        <div key={i}>
          <span className={C.gray}>{i === 0 ? "  ⎿ " : "    "}</span>
          <span className={g.passed === true ? C.ok : g.passed === false ? C.bad : C.gray}>
            {g.passed === true ? "✔" : g.passed === false ? "✘" : "◻"}{" "}
          </span>
          <span className={cn(C.fg, g.passed === false && "font-bold")}>{g.label.padEnd(17)}</span>
          <span className={C.gray}>{g.detail}</span>
        </div>
      ))}
      {task.postAuditNote ? (
        <div className={C.warn}>
          {"  ⚠ edited after this report; see "}
          {task.postAuditNote}
        </div>
      ) : null}
    </div>
  );
}

function ReadMarkdown({ file }: { file: MenuFile }) {
  return (
    <div>
      <ToolLine name="Read" arg={file.path} />
      <ResultLine message={`${file.lines} lines`} />
      <div className="my-1 max-w-[100ch] font-sans text-[13px] font-normal [&_h1]:font-bold [&_h2]:font-bold [&_h3]:font-semibold [&_strong]:font-bold leading-6 [&_a]:underline [&_code]:font-mono [&_code]:text-[12px] [&_code]:text-pink-700 dark:[&_code]:text-pink-300 [&_h1]:my-2 [&_h1]:text-center [&_h1]:font-bold [&_h2]:mt-3 [&_h2]:mb-1 [&_h2]:font-bold [&_h3]:mt-2 [&_h3]:font-semibold [&_li]:my-0.5 [&_ol]:list-decimal [&_ol]:ps-6 [&_p]:my-1.5 [&_pre]:my-2 [&_pre]:overflow-x-auto [&_pre]:rounded-md [&_pre]:bg-[var(--surface-muted)] [&_pre]:p-2 [&_pre_code]:text-[var(--foreground)] [&_table]:my-2 [&_td]:border [&_td]:border-[var(--border)] [&_td]:px-2 [&_th]:border [&_th]:border-[var(--border)] [&_th]:px-2 [&_ul]:list-disc [&_ul]:ps-6">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{file.text}</ReactMarkdown>
      </div>
    </div>
  );
}

function Code({ file }: { file: MenuFile }) {
  const lines = file.text.replace(/\n$/, "").split("\n");
  const w = String(lines.length).length;
  return (
    <div>
      <ToolLine name="Read" arg={file.path} />
      <ResultLine message={`${file.lines} lines`} />
      <div className="whitespace-pre">
        {lines.map((line, i) => (
          <div key={i}>
            <span className={C.muted}>{`${String(i + 1).padStart(w + 1)}  `}</span>
            <span className={C.fg}>{line.replace(/\t/g, "    ")}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

type DiffRow = { kind: "add" | "del" | "ctx" | "gap"; n: number | null; text: string };
type FileDiff = { path: string; rows: DiffRow[]; added: number; removed: number };

/** ui.py's parse_patch: per-file rows with new-file (or old-file for removals) line numbers. */
function parsePatch(patch: string): FileDiff[] {
  const files: FileDiff[] = [];
  let oldN = 0;
  let newN = 0;
  for (const line of patch.split("\n").filter((l, i, all) => i < all.length - 1 || l !== "")) {
    const f = files.at(-1);
    if (line.startsWith("diff --git")) files.push({ path: line.split(" b/").slice(1).join(" b/") || line, rows: [], added: 0, removed: 0 });
    else if (!f || /^(---|\+\+\+|index |new file|deleted file|\\)/.test(line)) continue;
    else if (line.startsWith("@@")) {
      const [oldPart, newPart] = line.split(/\s+/).slice(1, 3);
      oldN = Number(oldPart.slice(1).split(",")[0]);
      newN = Number(newPart.slice(1).split(",")[0]);
      if (f.rows.length) f.rows.push({ kind: "gap", n: null, text: "⋮" });
    } else if (line.startsWith("+")) {
      f.rows.push({ kind: "add", n: newN++, text: line.slice(1) });
      f.added++;
    } else if (line.startsWith("-")) {
      f.rows.push({ kind: "del", n: oldN++, text: line.slice(1) });
      f.removed++;
    } else {
      f.rows.push({ kind: "ctx", n: newN, text: line.slice(1) });
      oldN++;
      newN++;
    }
  }
  return files;
}

function Diff({ patch }: { patch: string }) {
  return (
    <div className="whitespace-pre">
      {parsePatch(patch).map((fd, i) => (
        <div key={i} className="w-max min-w-full">
          <ToolLine name="Update" arg={fd.path} color={C.ok} />
          <ResultLine message={`${fd.added} additions, ${fd.removed} removals`} />
          {fd.rows.map((r, k) =>
            r.kind === "gap" ? (
              <div key={k} className={C.muted}>{`${"".padStart(6)}  ⋮`}</div>
            ) : (
              <div key={k} className={r.kind === "add" ? C.addBg : r.kind === "del" ? C.delBg : undefined}>
                <span className={C.muted}>{`${String(r.n).padStart(6)} `}</span>
                <span className={r.kind === "add" ? C.ok : r.kind === "del" ? C.bad : C.muted}>{r.kind === "add" ? "+ " : r.kind === "del" ? "- " : "  "}</span>
                <span className={r.kind === "ctx" ? C.gray : C.fg}>{r.text.replace(/\t/g, "    ")}</span>
              </div>
            ),
          )}
          <div> </div>
        </div>
      ))}
    </div>
  );
}

function Tests({ sample }: { sample: MenuSample }) {
  return (
    <div>
      {sample.testLists.map((t) => (
        <div key={t.path}>
          <ToolLine name="Read" arg={t.path} />
          {t.count == null ? <ResultLine message="missing" ok={false} /> : <ResultLine message={`${t.count} tests · ${t.meaning}`} />}
        </div>
      ))}
      {sample.feature.map((f) => (
        <div key={f.path} className="mt-5">
          <Code file={f} />
        </div>
      ))}
    </div>
  );
}

function Files({ sample }: { sample: MenuSample }) {
  return (
    <div>
      <ToolLine name="List" arg={sample.dir} />
      <ResultLine message={`${sample.files.length} files`} />
      <div className="whitespace-pre">
        {sample.files.map((f) => (
          <div key={f.path}>
            <span className={C.fg}>{`    ${f.path.padEnd(44)}`}</span>
            <span className={C.gray}>{`${f.size.toLocaleString("en-US").padStart(8)} B`}</span>
          </div>
        ))}
      </div>
      {sample.toml ? <Code file={sample.toml} /> : null}
    </div>
  );
}

function Permission({ action }: { action: Action }) {
  return (
    <Panel title={<span className={C.accent}>{action.label}</span>} className="px-4 py-2">
      <div className={cn("whitespace-pre-wrap", C.fg)}>{commandText(action)}</div>
      <div className={cn("whitespace-pre-wrap", C.gray)}>{action.confirm}</div>
      <div> </div>
      <div className={C.fg}>Do you want to proceed?</div>
      <div>
        <span className={C.accent}>{"> "}</span>
        <span className={cn("font-bold", C.fg)}>1. Yes</span>
      </div>
      <div className={C.gray}>{"  2. No, go back"}</div>
    </Panel>
  );
}

function seconds(s: number | null) {
  if (s == null) return "";
  return s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s}s`;
}

function Recording({ out }: { out: RecordedOutput }) {
  return (
    <div className="whitespace-pre">
      {out.lines.map((line, i) => (
        <div key={i} className={outputTone(line)}>
          {line || " "}
        </div>
      ))}
    </div>
  );
}

function Report({ data }: { data: MenuData }) {
  const { report } = data;
  const th = "px-1.5 text-left font-bold";
  const td = "px-1.5 align-top";
  return (
    <div className="my-1">
      <div className="font-bold">tessera report — {report.files} recorded run summary file(s)</div>
      <table className="mt-2 border-collapse">
        <caption className="text-center italic">Tessera Run Summaries (Real Recorded Data)</caption>
        <thead className="border-b border-[var(--foreground)]/40">
          <tr>{["Src", "Run ID", "Acc/Rej", "Dist", "Tokens", "Est.Cost", "Time"].map((h) => <th key={h} className={th}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {report.runs.map((r) => (
            <tr key={r.runId}>
              <td className={cn(td, C.muted)}>{r.src}</td>
              <td className={cn(td, "font-bold")}>{r.runId}</td>
              <td className={td}>{r.accRej}</td>
              <td className={td}>{r.dist}</td>
              <td className={td}>{r.tokens}</td>
              <td className={td}>{r.cost}</td>
              <td className={td}>{r.time}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {report.tasks.length ? (
        <table className="mt-3 border-collapse">
          <caption className="text-center italic">Committed Sample Evidence (`evidence/task_*/`)</caption>
          <thead className="border-b border-[var(--foreground)]/40">
            <tr>{["Task ID", "Shape", "G6 Mutants", "Nop/Ora", "Solver / Status"].map((h) => <th key={h} className={th}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {report.tasks.map((t) => (
              <tr key={t.task}>
                <td className={cn(td, "font-bold")}>{t.task}</td>
                <td className={td}>{t.shape}</td>
                <td className={td}>{t.mutants}</td>
                <td className={td}>{t.nopOracle}</td>
                <td className={td}>{t.solver}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
    </div>
  );
}

function RunOutput({ action, data }: { action: Action; data: MenuData }) {
  let body: React.ReactNode;
  if (action.output === "report") {
    body = (
      <>
        <Report data={data} />
        <ResultLine message="done" ok />
        <div className={C.muted}>{"     shown from the same evidence files `tessera report` reads"}</div>
      </>
    );
  } else if (action.output === "live") {
    body = <ResultLine message="not run here: this page only replays recorded output, and live generation calls your LLM provider and costs money" ok={false} />;
  } else {
    const out = data.recorded[action.output as Recorded];
    body = out ? (
      <>
        <Recording out={out} />
        <ResultLine message={`done · took ${seconds(out.durationS)} in the recorded check`} ok />
        {action.output === "replay" ? (
          <div className={C.muted}>{"     output recorded by the check's own replay step (-o jobs/clean_container_replay)"}</div>
        ) : null}
      </>
    ) : (
      <ResultLine message="no recorded output for this command" ok={false} />
    );
  }
  return (
    <div>
      <ToolLine name="Bash" arg={commandText(action)} />
      {body}
    </div>
  );
}

/* ---------------------------------------------------------------- menu */

type Ask =
  | { kind: "main" }
  | { kind: "samples" }
  | { kind: "sample"; i: number }
  | { kind: "rejectedList" }
  | { kind: "rejected"; i: number }
  | { kind: "count"; action: Action }
  | { kind: "confirm"; action: Action };

const HINTS: Record<Ask["kind"], string> = {
  main: "number or /name · q to quit",
  samples: "task number · b back",
  sample: "i instructions · t tests · d reference diff · f files · b back",
  rejectedList: "task number · b back",
  rejected: "r requirements · d reference diff · b back",
  count: `how many tasks to generate? 1–${MAX_NEW_TASKS} · Enter: 1 · b back`,
  confirm: "1 or Enter: yes · 2: no",
};

type Block =
  | { t: "blank" }
  | { t: "menu" }
  | { t: "ask"; hint: string; value: string }
  | { t: "result"; message: string; ok?: boolean }
  | { t: "user"; text: string }
  | { t: "samplesList" }
  | { t: "rejectedList" }
  | { t: "sampleChecks"; i: number }
  | { t: "rejectedChecks"; i: number }
  | { t: "read"; file: MenuFile }
  | { t: "tests"; i: number }
  | { t: "files"; i: number }
  | { t: "diff"; patch: string }
  | { t: "permission"; action: Action }
  | { t: "run"; action: Action };

/** A hint such as "i instructions · b back", with each one-key option clickable. */
function Hint({ hint, onPick }: { hint: string; onPick?: (key: string) => void }) {
  const parts = hint.split(" · ");
  return (
    <div className={cn("whitespace-pre-wrap", C.gray)}>
      {"  "}
      {parts.map((p, i) => {
        const key = /^([a-z0-9])\b/.exec(p)?.[1];
        const clickable = onPick && key && !p.includes("–");
        return (
          <span key={i}>
            {i ? " · " : ""}
            {clickable ? (
              <button type="button" onClick={() => onPick(key)} className="cursor-pointer underline decoration-dotted underline-offset-4 hover:text-[var(--foreground)]">
                {p}
              </button>
            ) : (
              p
            )}
          </span>
        );
      })}
    </div>
  );
}

export function TesseraMenu({
  data,
  active,
  onQuit,
  onUpdate,
}: {
  data: MenuData;
  /** False once the menu has quit: its output stays, the prompt goes. */
  active: boolean;
  onQuit: () => void;
  /** Called after new output, so the terminal can follow it. */
  onUpdate: () => void;
}) {
  const [actions] = useState(() => buildActions(data.samplesDir));
  const [blocks, setBlocks] = useState<Block[]>([{ t: "blank" }, { t: "menu" }]);
  const [ask, setAsk] = useState<Ask>({ kind: "main" });
  const [input, setInput] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    onUpdate();
    if (active) inputRef.current?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blocks, active]);

  function answer(raw: string) {
    const value = raw.trim().toLowerCase();
    const out: Block[] = [{ t: "ask", hint: HINTS[ask.kind], value: raw.trim() }];
    let next: Ask = ask;
    const backToMenu = () => {
      out.push({ t: "blank" }, { t: "menu" });
      next = { kind: "main" };
    };
    const proceed = (picked: Action) => {
      const a = withFreshOutput(picked);
      if (a.confirm) {
        out.push({ t: "permission", action: a });
        next = { kind: "confirm", action: a };
      } else {
        out.push({ t: "run", action: a });
        backToMenu();
      }
    };

    switch (ask.kind) {
      case "main": {
        if (["q", "/q", "/quit", "quit", "exit"].includes(value)) {
          setBlocks((b) => [...b, ...out]);
          setInput("");
          onQuit();
          return;
        }
        const action = findAction(actions, value);
        if (!action) {
          out.push({ t: "result", message: "unknown choice" });
          backToMenu();
          break;
        }
        out.push({ t: "user", text: action.label });
        if (action.output === "browser") {
          if (action.slash === "/samples") {
            if (data.samples.length) {
              out.push({ t: "samplesList" });
              next = { kind: "samples" };
            } else {
              out.push({ t: "result", message: `no task packages in ${data.samplesDir}/`, ok: false });
              backToMenu();
            }
          } else if (data.rejected.length) {
            out.push({ t: "rejectedList" });
            next = { kind: "rejectedList" };
          } else {
            out.push({ t: "result", message: "no rejected tasks in evidence/rejected/", ok: false });
            backToMenu();
          }
        } else if (action.askCount) next = { kind: "count", action };
        else proceed(action);
        break;
      }
      case "samples":
      case "rejectedList": {
        const list = ask.kind === "samples" ? data.samples : data.rejected;
        if (value === "b" || value === "/b" || value === "") backToMenu();
        else if (/^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= list.length) {
          const i = Number(value) - 1;
          out.push({ t: "user", text: list[i].name });
          if (ask.kind === "samples") {
            out.push({ t: "sampleChecks", i });
            next = { kind: "sample", i };
          } else {
            out.push({ t: "rejectedChecks", i });
            next = { kind: "rejected", i };
          }
        } else out.push({ t: "result", message: "unknown choice" }, { t: ask.kind === "samples" ? "samplesList" : "rejectedList" });
        break;
      }
      case "sample": {
        const s = data.samples[ask.i];
        if (value === "i" || value === "/i") out.push({ t: "read", file: s.instruction });
        else if (value === "t" || value === "/t") out.push({ t: "tests", i: ask.i });
        else if (value === "f" || value === "/f") out.push({ t: "files", i: ask.i });
        else if (value === "d" || value === "/d") out.push({ t: "diff", patch: s.patch });
        else if (value === "b" || value === "/b" || value === "") {
          out.push({ t: "samplesList" });
          next = { kind: "samples" };
        } else out.push({ t: "result", message: "unknown choice" });
        break;
      }
      case "rejected": {
        const r = data.rejected[ask.i];
        if ((value === "r" || value === "/r") && r.requirements) out.push({ t: "read", file: r.requirements });
        else if ((value === "d" || value === "/d") && r.patch) out.push({ t: "diff", patch: r.patch });
        else if (value === "b" || value === "/b" || value === "") {
          out.push({ t: "rejectedList" });
          next = { kind: "rejectedList" };
        } else out.push({ t: "result", message: "unknown choice" });
        break;
      }
      case "count": {
        const n = value === "" ? 1 : /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= MAX_NEW_TASKS ? Number(value) : null;
        if (n == null) {
          out.push({ t: "result", message: "cancelled" });
          backToMenu();
        } else proceed(withTaskCount(ask.action, n));
        break;
      }
      case "confirm": {
        if (["", "1", "y", "yes"].includes(value)) out.push({ t: "run", action: ask.action });
        else out.push({ t: "result", message: "cancelled" });
        backToMenu();
        break;
      }
    }
    setBlocks((b) => [...b, ...out]);
    setAsk(next);
    setInput("");
  }

  const lastIndex = (t: Block["t"]) => blocks.findLastIndex((b) => b.t === t);
  const liveMenu = active && ask.kind === "main" ? lastIndex("menu") : -1;
  const liveSamples = active && ask.kind === "samples" ? lastIndex("samplesList") : -1;
  const liveRejected = active && ask.kind === "rejectedList" ? lastIndex("rejectedList") : -1;

  return (
    <div aria-label="Tessera menu" role="group">
      <Header data={data} />
      {blocks.map((b, i) => {
        switch (b.t) {
          case "blank":
            return <div key={i}> </div>;
          case "menu":
            return <MenuList key={i} actions={actions} live={i === liveMenu} pick={answer} />;
          case "ask":
            return (
              <div key={i}>
                <Hint hint={b.hint} />
                <Rule />
                <div className="whitespace-pre-wrap">
                  <span className={C.fg}>{"> "}</span>
                  {b.value}
                </div>
                <Rule />
              </div>
            );
          case "result":
            return <ResultLine key={i} message={b.message} ok={b.ok} />;
          case "user":
            return <UserMessage key={i} text={b.text} />;
          case "samplesList":
            return (
              <div key={i}>
                {data.samples.map((s, n) => (
                  <Pick key={s.name} live={i === liveSamples} onPick={() => answer(String(n + 1))}>
                    <span className={C.accent}>{`  ${n + 1}  `}</span>
                    <span className={C.fg}>{s.name.padEnd(36)}</span>
                    <span className={C.gray}>{s.status}</span>
                  </Pick>
                ))}
              </div>
            );
          case "rejectedList":
            return (
              <div key={i}>
                {data.rejected.map((r, n) => (
                  <Pick key={r.name} live={i === liveRejected} onPick={() => answer(String(n + 1))}>
                    <span className={C.accent}>{`  ${n + 1}  `}</span>
                    <span className={C.fg}>{r.name.padEnd(40)}</span>
                    <span className={C.gray}>failed at {r.firstFailingGate}</span>
                  </Pick>
                ))}
              </div>
            );
          case "sampleChecks":
            return <TaskChecks key={i} task={data.samples[b.i]} />;
          case "rejectedChecks": {
            const r: MenuRejected = data.rejected[b.i];
            return (
              <div key={i}>
                <TaskChecks task={r} />
                <div className={cn("whitespace-pre-wrap", C.fg)}>{`  ${r.title}`}</div>
                <ResultLine message={r.reason} ok={false} />
              </div>
            );
          }
          case "read":
            return <ReadMarkdown key={i} file={b.file} />;
          case "tests":
            return <Tests key={i} sample={data.samples[b.i]} />;
          case "files":
            return <Files key={i} sample={data.samples[b.i]} />;
          case "diff":
            return <Diff key={i} patch={b.patch} />;
          case "permission":
            return <Permission key={i} action={b.action} />;
          case "run":
            return <RunOutput key={i} action={b.action} data={data} />;
        }
      })}

      {active ? (
        <div>
          <Hint hint={HINTS[ask.kind]} onPick={answer} />
          <Rule />
          <form
            className="flex items-center"
            onSubmit={(e) => {
              e.preventDefault();
              answer(input);
            }}
          >
            <span className={cn("select-none", C.fg)}>{"> "}</span>
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              aria-label={`Tessera menu: ${HINTS[ask.kind]}`}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              className="min-w-0 flex-1 bg-transparent font-mono text-xs text-[var(--foreground)] caret-pink-500 outline-none"
            />
          </form>
          <Rule />
        </div>
      ) : null}
    </div>
  );
}

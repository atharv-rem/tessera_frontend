import { DownloadIcon } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { pageMetadata } from "@/lib/seo";
import { Alert } from "@/components/arc/alert/alert";
import { EmptyState } from "@/components/arc/empty-state/empty-state";
import { Skeleton } from "@/components/arc/skeleton/skeleton";
import { StatsBand } from "@/components/stats-band";
import { Markdown, PageHeader, Section, StatusBadge, gateName } from "../../_components/page-parts";
import {
  AcceptanceTable,
  GateExplorer,
  JsonBlock,
  MutationTable,
  PatchView,
  TaskTabs,
  TestFiles,
} from "../../_components/task-parts";
import { TaskPill } from "../../_components/status-pill";
import { plainReason } from "../../_lib/reasons";
import { repairsFor, type LogLine } from "../../_lib/run-log";
import { candidates, taskDetail, trimForViewer } from "../../_lib/tessera";
import styles from "../../dashboard.module.css";

export function generateStaticParams() {
  return candidates().map((c) => ({ id: c.short }));
}

export async function generateMetadata({ params }: PageProps<"/dashboard/tasks/[id]">) {
  const { id } = await params;
  const c = candidates().find((x) => x.short === id);
  if (!c) return { title: "Task not found — Tessera dashboard", robots: { index: false } };
  const outcome = c.status === "accepted" ? "an accepted task, with its instruction, patch, tests and checks" : "a candidate that was not accepted, with the check that stopped it and why";
  return pageMetadata(`/dashboard/tasks/${id}`, `${id}: ${c.title} — Tessera`, `${c.title} (${c.module}): ${outcome}.`);
}

const ran = (status: string | undefined) => status === "passed" || status === "failed";
/** A reward as a stats widget value, saying "none" instead of showing a zero that was never scored. */
const rewardStat = (n: number | null | undefined) => (n == null ? { value: 0, text: "none" } : { value: n, decimals: 1 });
/** "parameter_validation_rules" -> "Parameter validation rules". */
/**
 * Every task is prerendered (generateStaticParams), so a page load gets the full
 * HTML. The id is read inside <Suspense> so client navigations have a shell to
 * show at once; links to tasks use prefetch={true} to fetch the task itself too.
 */
export default function TaskPage({ params }: PageProps<"/dashboard/tasks/[id]">) {
  return (
    <Suspense
      fallback={
        <main className={styles.page} aria-busy>
          <Skeleton lines={10} label="Loading the task" />
        </main>
      }
    >
      <Task params={params} />
    </Suspense>
  );
}

async function Task({ params }: { params: PageProps<"/dashboard/tasks/[id]">["params"] }) {
  const { id } = await params;
  const t = taskDetail(id);
  if (!t) notFound();
  const c = t.candidate;
  const accepted = c.status === "accepted";
  const gate = (key: string) => c.gates.find((g) => g.key === key);

  const tabs: { value: string; label: string; content: React.ReactNode }[] = [
    {
      value: "instruction",
      label: "Instruction",
      content: t.instruction ? (
        <Markdown>{t.instruction.markdown}</Markdown>
      ) : (
        <EmptyState title="No instruction saved" description="The pipeline did not save an instruction or requirements file for this task." />
      ),
    },
    {
      value: "patch",
      label: "Patch",
      content: t.patch ? (
        <PatchView patch={t.patch} />
      ) : (
        <EmptyState title="No patch saved" description="The pipeline did not save a reference patch for this task." />
      ),
    },
    {
      value: "tests",
      label: "Tests",
      content: t.tests.length ? (
        <div className={styles.stack}>
          <StatsBand
            label="Test counts"
            stats={[
              { label: "Feature tests", value: t.f2pCount ?? 0, caption: "Fail before the fix, pass after" },
              { label: "Existing tests", value: t.p2pCount ?? 0, caption: "Must keep passing" },
              { label: "Requirements", value: t.acceptance.length },
            ]}
          />
          {t.acceptance.length ? <AcceptanceTable rows={t.acceptance} /> : null}
          <TestFiles files={t.tests} />
        </div>
      ) : (
        <EmptyState
          title="No tests saved"
          description="Rejected tasks are never packaged, so their tests were not kept."
        />
      ),
    },
  ];

  if (ran(gate("G6")?.status)) {
    tabs.push({
      value: "mutation",
      label: "Planted bugs",
      content: t.mutations.length ? (
        <MutationTable rows={t.mutations} />
      ) : (
        <EmptyState title="No planted bugs recorded" description="G6 ran but saved no results." />
      ),
    });
  }
  if (ran(gate("Harbor_official")?.status)) {
    tabs.push({
      value: "harbor",
      label: "Harbor",
      content: (
        <div className={styles.stack}>
          <StatsBand
            label="Harbor scores"
            stats={[
              { label: "Do-nothing score", caption: "Must be 0.0", ...rewardStat(c.harbor?.nop) },
              { label: "Right-answer score", caption: "Must be 1.0", ...rewardStat(c.harbor?.oracle) },
            ]}
          />
          {t.harborRuns.length ? (
            t.harborRuns.map((r) => (
              <JsonBlock
                key={r.agent}
                name={`${r.agent}_grading_summary`}
                label={`Harbor ${r.agent} run output`}
                data={trimForViewer(r.summary)}
              />
            ))
          ) : (
            <JsonBlock name="Harbor_official" label="Harbor gate record" data={trimForViewer(gate("Harbor_official")?.record)} />
          )}
        </div>
      ),
    });
  }
  if (ran(gate("G7_solver")?.status)) {
    tabs.push({
      value: "solve",
      label: "Blind solve",
      content: c.g7 ? (
        <StatsBand
          label="Blind solve results"
          stats={[
            { label: "Score", ...rewardStat(c.g7.reward) },
            { label: "Feature tests passed", value: c.g7.f2pPassed ?? 0, suffix: `of ${c.g7.f2pTotal ?? 0}` },
            { label: "Existing tests broken", value: c.g7.regressions ?? 0 },
            { label: "Attempts", value: c.g7.attempts },
          ]}
        />
      ) : (
        <EmptyState title="No solver result" description="G7 ran but saved no score." />
      ),
    });
  }

  const repairs = repairsFor(c.id);
  const plain = plainReason(c);
  const quote = (l: LogLine) => (
    <Link href={`/dashboard/log#L${l.n}`} className={styles.logQuote} key={l.n}>
      <span className={styles.logNo}>{l.n}</span>
      <span>{l.text.trim()}</span>
    </Link>
  );

  return (
    <main className={`${styles.page} ${styles.overview} ${styles.taskPage}`}>
      <PageHeader
        before={
          <div>
            <TaskPill id={c.short} />
          </div>
        }
        title={c.title}
        titleAction={
          <>
            <StatusBadge status={c.status} />
            {accepted ? (
              <a href={`/packages/${c.id}.zip`} download className={`${styles.downloadButton} ${styles.downloadButtonOutline}`}>
                <DownloadIcon size={14} aria-hidden="true" />
                Download task package
              </a>
            ) : null}
          </>
        }
      />

      {!accepted ? (
        <Alert tone="danger" title={`Stopped at ${gateName(c.firstFailingGate)}`}>
          {plain && plain.text !== plain.raw ? (
            <>
              {plain.text}
              <span className={styles.rawReason}>
                Logged reason: <span className={styles.mono}>{plain.raw}</span>
              </span>
            </>
          ) : (
            c.reason
          )}
        </Alert>
      ) : null}

      {repairs.length ? (
        <Section title="Repair history">
          <p className={styles.meta} style={{ marginBottom: 8 }}>
            When a check failed, the pipeline showed the error to the model, let it fix the task, and ran the checks again.
            Lines are quoted from run.log; click one to see it in the full log.
          </p>
          <ol className={styles.repairList}>
            {repairs.map((r) => (
              <li key={r.line.n}>
                <p className={styles.repairHead}>
                  Repair #{r.number} after <span className={styles.mono}>{r.after}</span>
                </p>
                <div className={styles.logQuotes}>
                  {r.failure.length ? r.failure.map(quote) : null}
                  {quote(r.line)}
                  {r.notes.map(quote)}
                </div>
                {!r.failure.length ? (
                  <p className={styles.meta}>The log records no failure line for this check before the repair.</p>
                ) : null}
              </li>
            ))}
          </ol>
        </Section>
      ) : null}

      <section className={styles.card} aria-label="Checks" id="gates" style={{ scrollMarginTop: 16 }}>
        <GateExplorer
          reason={c.reason}
          gates={c.gates.map((g) => ({ key: g.key, label: g.label, status: g.status, record: trimForViewer(g.record) }))}
        />
      </section>

      <Section id="task-files">
        <TaskTabs tabs={tabs} />
      </Section>
    </main>
  );
}

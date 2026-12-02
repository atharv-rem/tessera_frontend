import Link from "next/link";
import { notFound } from "next/navigation";
import { Alert } from "@/components/arc/alert/alert";
import { EmptyState } from "@/components/arc/empty-state/empty-state";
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
import { candidates, taskDetail, trimForViewer } from "../../_lib/tessera";
import styles from "../../dashboard.module.css";

export function generateStaticParams() {
  return candidates().map((c) => ({ id: c.short }));
}

export async function generateMetadata({ params }: PageProps<"/dashboard/tasks/[id]">) {
  const { id } = await params;
  return { title: `${id} — Tessera dashboard` };
}

const ran = (status: string | undefined) => status === "passed" || status === "failed";
const reward = (n: number | null | undefined) => (n == null ? "none" : n.toFixed(1));

export default async function TaskPage({ params }: PageProps<"/dashboard/tasks/[id]">) {
  const { id } = await params;
  const t = taskDetail(id);
  if (!t) notFound();
  const c = t.candidate;
  const accepted = c.status === "accepted";
  const gate = (key: string) => c.gates.find((g) => g.key === key);
  const parent = accepted ? { href: "/dashboard/accepted", label: "Accepted" } : { href: "/dashboard/rejected", label: "Rejected" };

  const tabs: { value: string; label: string; content: React.ReactNode }[] = [
    {
      value: "instruction",
      label: "Instruction",
      content: t.instruction ? (
        <div className={styles.stack}>
          <p className={styles.meta}>
            {accepted
              ? "instruction.md: the only file the agent sees."
              : "requirements.md: rejected tasks are never packaged, so there is no instruction.md."}
          </p>
          <Markdown>{t.instruction.markdown}</Markdown>
        </div>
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
          <dl className={styles.facts}>
            <div>
              <dt>Fail-to-pass tests</dt>
              <dd>{t.f2pCount}</dd>
            </div>
            <div>
              <dt>Pass-to-pass tests</dt>
              <dd>{t.p2pCount?.toLocaleString("en-US")}</dd>
            </div>
            <div>
              <dt>Requirements</dt>
              <dd>{t.acceptance.length}</dd>
            </div>
          </dl>
          {t.acceptance.length ? <AcceptanceTable rows={t.acceptance} /> : null}
          <TestFiles files={t.tests} />
        </div>
      ) : (
        <EmptyState
          title="No packaged tests"
          description="Rejected tasks are never packaged, so their tests were not kept."
        />
      ),
    },
  ];

  if (ran(gate("G6")?.status)) {
    tabs.push({
      value: "mutation",
      label: "Mutation",
      content: t.mutations.length ? (
        <MutationTable rows={t.mutations} />
      ) : (
        <EmptyState title="No mutants recorded" description="G6 ran but saved no mutant outcomes." />
      ),
    });
  }
  if (ran(gate("Harbor_official")?.status)) {
    tabs.push({
      value: "harbor",
      label: "Harbor",
      content: (
        <div className={styles.stack}>
          <dl className={styles.facts}>
            <div>
              <dt>nop reward (must be 0.0)</dt>
              <dd>{reward(c.harbor?.nop)}</dd>
            </div>
            <div>
              <dt>oracle reward (must be 1.0)</dt>
              <dd>{reward(c.harbor?.oracle)}</dd>
            </div>
          </dl>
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
        <dl className={styles.facts}>
          <div>
            <dt>Reward</dt>
            <dd>{reward(c.g7.reward)}</dd>
          </div>
          <div>
            <dt>Fail-to-pass passed</dt>
            <dd>
              {c.g7.f2pPassed ?? 0} / {c.g7.f2pTotal ?? 0}
            </dd>
          </div>
          <div>
            <dt>Regression failures</dt>
            <dd>{c.g7.regressions ?? 0}</dd>
          </div>
          <div>
            <dt>Attempts</dt>
            <dd>{c.g7.attempts}</dd>
          </div>
        </dl>
      ) : (
        <EmptyState title="No solver result" description="G7 ran but saved no grading." />
      ),
    });
  }

  return (
    <main className={styles.page}>
      <PageHeader
        before={
          <nav aria-label="Breadcrumb">
            <ol className={styles.breadcrumb}>
              <li>
                <Link href={parent.href}>{parent.label}</Link>
              </li>
              <li aria-hidden>/</li>
              <li aria-current="page">{c.short}</li>
            </ol>
          </nav>
        }
        title={c.title}
        meta={
          <>
            <span className={styles.mono}>{c.id}</span>
            <StatusBadge status={c.status} />
            <span>
              {c.module} · {c.axis} · {c.filesChanged.length} file{c.filesChanged.length === 1 ? "" : "s"} changed
            </span>
            <span>
              {c.repairs} repair{c.repairs === 1 ? "" : "s"}
            </span>
          </>
        }
      />

      {!accepted ? (
        <Alert tone="danger" title={`Stopped at ${gateName(c.firstFailingGate)}`}>
          {c.reason}
        </Alert>
      ) : null}

      <Section title="Gates">
        <GateExplorer
          reason={c.reason}
          gates={c.gates.map((g) => ({ key: g.key, label: g.label, status: g.status, record: trimForViewer(g.record) }))}
        />
      </Section>

      <Section>
        <TaskTabs tabs={tabs} />
      </Section>
    </main>
  );
}

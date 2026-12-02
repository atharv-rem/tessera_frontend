import type { Metadata } from "next";
import { CodeBlock } from "@/components/arc/code-block/code-block";
import { Timeline } from "@/components/arc/timeline/timeline";
import { TreeView, type TreeNode } from "@/components/arc/tree-view/tree-view";
import { PageHeader, Section, formatSeconds } from "../_components/page-parts";
import { evidenceTree, oneCommand, tesseraRepoUrl, verifyRuns, type EvidenceNode } from "../_lib/tessera";
import styles from "../dashboard.module.css";

export const metadata: Metadata = { title: "Reproduce — Tessera dashboard" };

const toTree = (nodes: EvidenceNode[]): TreeNode[] =>
  nodes.map((n) => ({ id: n.path, label: n.name, children: n.children ? toTree(n.children) : undefined }));

export default function Reproduce() {
  const runs = verifyRuns();
  const repo = tesseraRepoUrl();
  const tree = evidenceTree();
  // Placed after the newest log so each row shows its date rather than "Today".
  const now = Date.parse(runs.at(-1)?.at ?? "2026-01-01") + 7 * 86_400_000;

  return (
    <main className={styles.page}>
      <PageHeader
        title="Reproduce"
        lede="Check every accepted task yourself, from a fresh clone, with only Linux (or WSL2) and Docker."
      />

      <Section title="One-command check">
        <CodeBlock code={oneCommand()} filename="Terminal" language="bash" />
        <p className={styles.caption}>Copied from the top of the Tessera README.</p>
      </Section>

      <Section title="Verification history">
        <Timeline
          label="Clean-container verification runs"
          now={now}
          events={runs.map((r) => ({
            id: r.file,
            at: r.at,
            title: `${r.exitCode === 0 || r.exitCode === null ? "Verified" : "Failed"} ${r.commit ? `commit ${r.commit}` : "a checkout"}: ${r.testsPassed ?? "?"} pipeline tests passed`,
            meta: [
              `nop ${r.nopPassed} / 5, oracle ${r.oraclePassed} / 5`,
              r.durationS ? formatSeconds(r.durationS) : null,
              r.timeLogged ? null : "time not logged",
              r.file,
            ]
              .filter(Boolean)
              .join(" · "),
            tone: r.exitCode && r.exitCode !== 0 ? "danger" : "success",
          }))}
        />
      </Section>

      <div className={styles.split}>
        <Section title="Honesty notes">
          <ul className={styles.list} style={{ gap: 12 }}>
            <li>
              <a className={styles.link} href={`${repo}/blob/main/MANUAL_STEPS.md`} target="_blank" rel="noreferrer">
                MANUAL_STEPS.md
              </a>
              <span className={styles.listSub}> · every manual step, including the archived Batch 2 task_012 test edit</span>
            </li>
            <li>
              <a className={styles.link} href={`${repo}/blob/main/docs/LIMITATIONS.md`} target="_blank" rel="noreferrer">
                docs/LIMITATIONS.md
              </a>
              <span className={styles.listSub}> · what Tessera does not prove</span>
            </li>
          </ul>
        </Section>
        <Section title="Evidence folder">
          <TreeView aria-label="Evidence folder" nodes={toTree(tree.tree)} />
          <p className={styles.caption}>
            evidence/ at Tessera commit <span className={styles.mono}>{tree.commit}</span>.
          </p>
        </Section>
      </div>
    </main>
  );
}

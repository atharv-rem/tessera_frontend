import type { Metadata } from "next";
import { ArrowRightIcon, ArrowUpRightIcon, TriangleAlertIcon, WrenchIcon } from "lucide-react";
import { dashboardMetadata } from "../_lib/page-metadata";
import { Timeline } from "@/components/arc/timeline/timeline";
import { preloadFileTree } from "@pierre/trees/ssr";
import { Terminal } from "@/components/terminal";
import { EvidenceTree } from "../_components/evidence-tree";
import { evidenceTreeOptions } from "../_components/evidence-tree-options";
import { InlineMd, PageHeader, Section, formatSeconds } from "../_components/page-parts";
import { evidenceTree, honestyNotes, oneCommand, tesseraRepoUrl, verifyRuns, type EvidenceNode } from "../_lib/tessera";
import styles from "../dashboard.module.css";

export const metadata: Metadata = dashboardMetadata("/dashboard/reproduce", "Reproduce — Tessera dashboard");

/** @pierre/trees takes flat paths; a trailing slash keeps an empty folder. Paths are shown relative to evidence/. */
const toPaths = (nodes: EvidenceNode[]): string[] =>
  nodes.flatMap((n) => {
    const path = n.path.replace(/^evidence\//, "");
    if (!n.children) return [path];
    return n.children.length ? toPaths(n.children) : [`${path}/`];
  });

export default function Reproduce() {
  const runs = verifyRuns();
  const repo = tesseraRepoUrl();
  const tree = evidenceTree();
  const paths = toPaths(tree.tree);
  const notes = honestyNotes();
  const limitationsUrl = `${repo}/blob/main/docs/LIMITATIONS.md`;
  const documents = [
    {
      Icon: WrenchIcon,
      file: "MANUAL_STEPS.md",
      count: `${notes.manualEntries} entries`,
      about: "Every step done by hand, including the task_012 test edit in Batch 2 (archived)",
      href: `${repo}/blob/main/MANUAL_STEPS.md`,
    },
    {
      Icon: TriangleAlertIcon,
      file: "docs/LIMITATIONS.md",
      count: `${notes.limitations.length} limitations`,
      about: "What Tessera does not prove",
      href: limitationsUrl,
    },
  ];
  // Placed after the newest log so each row shows its date rather than "Today".
  const now = Date.parse(runs.at(-1)?.at ?? "2026-01-01") + 7 * 86_400_000;

  return (
    <main className={`${styles.page} ${styles.overview} ${styles.reproduce}`}>
      <PageHeader
        title="Reproduce"
        lede="Check every accepted task yourself, from a fresh clone, with only Linux (or WSL2) and Docker."
      />

      <Terminal label="One-command check" title="Terminal · bash" script={oneCommand()} />

      <Section title="Past checks">
        <Timeline
          label="Checks run from a fresh container"
          countNoun={{ one: "check", other: "checks" }}
          now={now}
          events={runs.map((r) => ({
            id: r.file,
            at: r.at,
            // Logs without a time of day: show the date alone, not a made-up midnight.
            dateOnly: !r.timeLogged,
            timeText: "time not logged",
            title: `${r.exitCode === 0 || r.exitCode === null ? "Verified" : "Failed"} ${r.commit ? `commit ${r.commit}` : "a checkout"}: ${r.testsPassed ?? "?"} pipeline tests passed`,
            meta: [
              `Do-nothing check ${r.nopPassed} / 5, right-answer check ${r.oraclePassed} / 5`,
              r.durationS ? formatSeconds(r.durationS) : null,
              r.file,
            ]
              .filter(Boolean)
              .join(" · "),
            tone: r.exitCode && r.exitCode !== 0 ? "danger" : "success",
          }))}
        />
      </Section>

      <div className={styles.split}>
        <section className={`${styles.card} ${styles.notes}`} aria-label="Honesty notes">
          <h2 className={styles.sectionTitle}>Honesty notes</h2>
          <ul className={styles.list} style={{ gap: 8 }}>
            {documents.map((d) => (
              <li key={d.file}>
                <a className={styles.noteLink} href={d.href} target="_blank" rel="noreferrer">
                  <span className={styles.noteIcon}>
                    <d.Icon size={16} aria-hidden="true" />
                  </span>
                  <span className={styles.noteText}>
                    <span className={styles.noteHead}>
                      <span className={styles.noteFile}>{d.file}</span>
                      <span className={styles.noteCount}>{d.count}</span>
                    </span>
                    <span className={styles.listSub}>{d.about}</span>
                  </span>
                  <ArrowUpRightIcon size={16} aria-hidden="true" className={styles.noteArrow} />
                  <span className={styles.srOnly}> (opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
          <h3 className={styles.noteSubhead}>Known limitations include</h3>
          <ol className={styles.noteList}>
            {notes.limitations.slice(0, 5).map((title) => (
              <li key={title}>
                <span>
                  <InlineMd>{title}</InlineMd>
                </span>
              </li>
            ))}
          </ol>
          <a className={styles.noteMore} href={`${limitationsUrl}#known-limitations`} target="_blank" rel="noreferrer">
            Read all {notes.limitations.length} limitations
            <ArrowRightIcon size={14} aria-hidden="true" />
          </a>
        </section>
        <Section title="Evidence folder">
          <EvidenceTree paths={paths} preloadedData={preloadFileTree(evidenceTreeOptions(paths))} />
          <p className={styles.caption}>
            The evidence/ folder at Tessera commit <span className={styles.mono}>{tree.commit}</span>.
          </p>
        </Section>
      </div>
    </main>
  );
}

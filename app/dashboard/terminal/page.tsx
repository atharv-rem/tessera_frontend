import type { Metadata } from "next";
import { CopyButton } from "@/components/arc/copy-button/copy-button";
import { SHELLS } from "@/app/_home/check-command";
import { ReplayTerminal } from "../_components/replay-terminal";
import { PageHeader } from "../_components/page-parts";
import { dashboardMetadata } from "../_lib/page-metadata";
import { oneCommand, replayRun } from "../_lib/tessera";
import styles from "../dashboard.module.css";

export const metadata: Metadata = dashboardMetadata("/dashboard/terminal", "Terminal — Tessera dashboard");

export default function TerminalPage() {
  const run = replayRun();

  const commands = (
    <section aria-label="Run it yourself" className="grid min-w-0 gap-4">
      {SHELLS.map((s) => (
        <div
          key={s.id}
          className="flex min-w-0 items-center gap-3 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface-muted)] py-1 ps-3 pe-1"
        >
          <span className="w-24 shrink-0 text-xs font-semibold text-[var(--text-muted)]">{s.label}</span>
          <span aria-hidden="true" className="font-mono text-xs font-bold text-emerald-600 select-none dark:text-emerald-400">
            {s.prompt}
          </span>
          <code tabIndex={0} className="min-w-0 flex-1 overflow-x-auto py-1.5 font-mono text-xs whitespace-nowrap">
            {s.command}
          </code>
          <CopyButton label={`Copy the ${s.label} command`} value={s.command} iconOnly variant="plain" />
        </div>
      ))}
    </section>
  );

  return (
    // One 16px gap throughout: header, the two commands, the terminal, and the step list beside them.
    <main className={`${styles.page} ${styles.overview} ${styles.reproduce}`} style={{ gap: 16 }}>
      <PageHeader title="Terminal" lede="A replay of the README's one-command check, recorded on 2 December 2026." />
      <ReplayTerminal run={run} command={oneCommand()} before={commands} />
    </main>
  );
}

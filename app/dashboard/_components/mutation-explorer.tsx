"use client";

import {
  ArrowRightIcon,
  BugIcon,
  CircleCheckIcon,
  ClipboardListIcon,
  FileCodeIcon,
  MousePointerClickIcon,
  SearchIcon,
  TerminalIcon,
  TriangleAlertIcon,
  WrenchIcon,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { StatsBand } from "@/components/stats-band";
import type { Mutant } from "../_lib/tessera";
import { DitherFill } from "./dither-charts";
import { StatusPill, TaskPill } from "./status-pill";
import styles from "../dashboard.module.css";

type Row = { short: string; title: string; threshold: number | null; mutants: Mutant[] };
type Survivor = {
  short: string;
  mutant: string;
  threshold: number | null;
  caught: number;
  total: number;
  repairLine: { n: number; text: string } | null;
};

const pct = (n: number, d: number) => (d ? `${Math.round((n / d) * 100)}%` : "–");
const key = (short: string, id: string) => `${short}/${id}`;

/**
 * One row per accepted task, one square per mutant. The selection lives in
 * the URL hash (#task_003/M12_return_val_none), so a mutant can be linked to.
 */
export function MutationExplorer({ rows, killed, total, survivors }: { rows: Row[]; killed: number; total: number; survivors: Survivor[] }) {
  const [selected, setSelected] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fromHash = () => {
      const h = decodeURIComponent(window.location.hash.slice(1));
      const [short, id] = h.split("/");
      if (rows.some((r) => r.short === short && r.mutants.some((m) => m.id === id))) setSelected(key(short, id));
      else if (rows.some((r) => r.short === short)) setSelected(key(short, rows.find((r) => r.short === short)!.mutants[0]?.id ?? ""));
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [rows]);

  const select = (k: string, focusPanel = false) => {
    setSelected(k);
    history.replaceState(null, "", `#${k}`);
    if (focusPanel) requestAnimationFrame(() => {
      panelRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
      panelRef.current?.focus({ preventScroll: true });
    });
  };

  const [selShort, selId] = selected?.split("/") ?? [];
  const row = rows.find((r) => r.short === selShort);
  const m = row?.mutants.find((x) => x.id === selId);
  const survivor = m && !m.killed ? survivors.find((s) => s.short === selShort && s.mutant === m.id) : undefined;

  return (
    <div className={styles.stack}>
      <StatsBand
        label="Mutation totals"
        stats={[
          { label: "Kill rate", value: (killed / total) * 100, decimals: 1, suffix: "%", caption: "Across accepted tasks" },
          { label: "Mutants caught", value: killed, suffix: `of ${total}`, caption: "The feature tests failed on them" },
          { label: "Survived", value: total - killed, suffix: `of ${total}`, caption: "The feature tests still passed" },
          { label: "Tasks tested", value: rows.length, caption: "Every accepted task" },
        ]}
      />
      <div className={styles.mutationLayout}>
        <section className={styles.mutationList} aria-label="Mutants by task">
          <div className={styles.mutationHead}>
            <span className={styles.mutationKey} aria-hidden>
              <span className={styles.mutantSwatch} data-killed="true" /> Caught
              <span className={styles.mutantSwatch} data-killed="false" /> Survived
            </span>
          </div>

          <ul className={styles.mutationRows}>
            {rows.map((r) => {
              const caught = r.mutants.filter((x) => x.killed).length;
              return (
                <li key={r.short} className={styles.mutationRow} data-selected={selShort === r.short || undefined}>
                  <div className={styles.mutationLabel}>
                    <Link href={`/dashboard/tasks/${r.short}#mutation`} prefetch className={styles.pillLink}>
                      <TaskPill id={r.short} />
                    </Link>
                    <span className={styles.mutationTitle} title={r.title}>
                      {r.title}
                    </span>
                    <span className={styles.mutationScoreGroup}>
                      <span className={styles.mutationCount}>{`${caught}/${r.mutants.length}`}</span>
                      <span className={styles.mutationPct} data-full={caught === r.mutants.length}>
                        {pct(caught, r.mutants.length)}
                      </span>
                    </span>
                  </div>
                  <div className={styles.mutantCells} role="group" aria-label={`${r.short} mutants`}>
                    {r.mutants.map((x) => {
                      const k = key(r.short, x.id);
                      return (
                        <button
                          key={x.id}
                          type="button"
                          className={styles.mutantCell}
                          data-killed={x.killed}
                          aria-pressed={selected === k}
                          aria-label={`${r.short} ${x.id}: ${x.killed ? "caught" : "survived"}`}
                          title={`${x.id}: ${x.killed ? "caught" : "survived"}`}
                          onClick={() => select(k, true)}
                        >
                          <DitherFill color={x.killed ? "blue" : "lightblue"} dim={1} />
                        </button>
                      );
                    })}
                  </div>
                </li>
              );
            })}
          </ul>

          {survivors.length > 0 && (
            <div className={styles.survivorList}>
              {survivors.map((s) => (
                <article key={key(s.short, s.mutant)} className={styles.survivor}>
                  <header className={styles.survivorHead}>
                    <span className={styles.survivorIcon}>
                      <BugIcon size={18} aria-hidden="true" />
                    </span>
                    <div className={styles.survivorName}>
                      <p>{survivors.length === 1 ? "One mutant survived" : `Survivor in ${s.short}`}</p>
                      <p>
                        <span className={styles.mono}>{s.mutant}</span> in {s.short}
                      </p>
                    </div>
                    <span className={styles.survivorVerdict}>
                      <CircleCheckIcon size={14} aria-hidden="true" />
                      G6 passed
                    </span>
                  </header>
                  <div className={styles.survivorScore}>
                    <p>
                      <span>
                        <strong>{s.caught}</strong> of {s.total} mutants caught
                      </span>
                      <strong>{pct(s.caught, s.total)}</strong>
                    </p>
                    <div className={styles.survivorTrack} aria-hidden="true">
                      <span style={{ width: pct(s.caught, s.total) }} />
                      {s.threshold != null ? <i style={{ left: `${s.threshold * 100}%` }} /> : null}
                    </div>
                    <p className={styles.survivorNote}>
                      {s.threshold != null ? `The marker is the ${Math.round(s.threshold * 100)}% G6 requires.` : "G6 requires the configured share to be caught."}
                    </p>
                  </div>
                  <button type="button" className={styles.survivorButton} onClick={() => select(key(s.short, s.mutant), true)}>
                    <SearchIcon size={14} aria-hidden="true" />
                    Inspect the surviving mutant
                    <ArrowRightIcon size={14} aria-hidden="true" />
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className={`${styles.card} ${styles.mutantPanel}`} aria-labelledby="detail-title">
          <div ref={panelRef} tabIndex={-1} aria-live="polite" className={styles.stack} style={{ outline: "none" }}>
            <div className={styles.mutantHead}>
              <div className={styles.mutantName}>
                {m ? <span className={styles.mutantEyebrow}>Mutant</span> : null}
                <h2 id="detail-title" className={`${styles.sectionTitle} ${m ? styles.mono : ""}`} style={{ margin: 0 }}>
                  {m ? m.id : "Mutant details"}
                </h2>
              </div>
              {m ? <StatusPill status={m.killed ? "accepted" : "rejected"} label={m.killed ? "Caught" : "Survived"} /> : null}
            </div>
            {m && row ? (
              <>
                <dl className={styles.mutantFacts}>
                  <div>
                    <dt>
                      <ClipboardListIcon size={15} aria-hidden="true" />
                      Task
                    </dt>
                    <dd>
                      <Link href={`/dashboard/tasks/${row.short}#mutation`} prefetch className={styles.pillLink}>
                        <TaskPill id={row.short} />
                      </Link>
                    </dd>
                  </div>
                  <div>
                    <dt>
                      <WrenchIcon size={15} aria-hidden="true" />
                      Operator
                    </dt>
                    <dd>
                      <span className={`${styles.mono} ${styles.mutantChip}`}>{m.operator}</span>
                    </dd>
                  </div>
                  <div>
                    <dt>
                      <TerminalIcon size={15} aria-hidden="true" />
                      Test run return code
                    </dt>
                    <dd>
                      <span className={`${styles.mono} ${styles.mutantChip}`}>{m.rc ?? "not recorded"}</span>
                    </dd>
                  </div>
                </dl>
                {m.file ? (
                  <figure className={styles.miniDiff} aria-label={`Change made by ${m.id}`}>
                    <figcaption className={styles.mono}>
                      <FileCodeIcon size={14} aria-hidden="true" />
                      {m.file}
                    </figcaption>
                    <pre>
                      <code>
                        <span data-sign="-">
                          <span aria-hidden>-</span>
                          <span>
                            <span className={styles.srOnly}>Before: </span>
                            {m.before}
                          </span>
                        </span>
                        <span data-sign="+">
                          <span aria-hidden>+</span>
                          <span>
                            <span className={styles.srOnly}>After: </span>
                            {m.after}
                          </span>
                        </span>
                      </code>
                    </pre>
                  </figure>
                ) : (
                  <p className={styles.meta}>{m.desc}</p>
                )}
                <div className={styles.verdict} data-killed={m.killed}>
                  {m.killed ? <CircleCheckIcon size={16} aria-hidden="true" /> : <TriangleAlertIcon size={16} aria-hidden="true" />}
                  <div>
                    <p>
                      {m.killed
                        ? "The feature tests failed with this change in place, so they would catch this bug."
                        : "The feature tests still passed with this change in place, so they would not catch this bug."}
                    </p>
                    {survivor && (
                      <p>
                        {survivor.short} still passed G6: {survivor.caught} of {survivor.total} caught (
                        {pct(survivor.caught, survivor.total)}), above the{" "}
                        {survivor.threshold != null ? `${Math.round(survivor.threshold * 100)}%` : ""} threshold.
                        {survivor.repairLine ? (
                          <>
                            {" "}
                            The pipeline also sent the task back for a repair because of this survivor, and it survived the
                            repaired tests too:{" "}
                            <Link href={`/dashboard/log#L${survivor.repairLine.n}`} className={styles.link}>
                              see run.log line {survivor.repairLine.n}
                            </Link>
                            .
                          </>
                        ) : null}
                      </p>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <div className={styles.mutantEmpty}>
                <MousePointerClickIcon size={22} aria-hidden="true" />
                <p>Pick a square on the left to see the mutant&apos;s change and result.</p>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

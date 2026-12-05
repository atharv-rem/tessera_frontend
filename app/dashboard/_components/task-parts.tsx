"use client";

import { BugIcon, ContainerIcon, EyeOffIcon, FileDiffIcon, FileTextIcon, FlaskConicalIcon, type LucideIcon } from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { Badge } from "@/components/arc/badge/badge";
import { Skeleton } from "@/components/arc/skeleton/skeleton";
import { SortableDataTable } from "@/components/arc/sortable-data-table/sortable-data-table";
import { Stepper } from "@/components/arc/stepper/stepper";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/arc/tabs/tabs";
import { JsonExplorer, type JsonValue } from "@/components/json-explorer";
import styles from "../dashboard.module.css";

// The patch and test viewers use @pierre/diffs, the biggest library on the page.
// They only render in the browser, inside tabs that are closed when the page
// opens, so they load on demand (and in the background once the page is idle).
const importViewers = () => import("./code-viewers");

/* ------------------------------------------------------------ gates */

export type GateStep = {
  key: string;
  label: string;
  status: "passed" | "failed" | "not_run";
  record: unknown;
};

export function GateExplorer({ gates, reason }: { gates: GateStep[]; reason: string | null }) {
  const failedAt = gates.findIndex((g) => g.status === "failed");
  const current = failedAt >= 0 ? failedAt : gates.length;
  const lastRun = failedAt >= 0 ? failedAt : gates.length - 1;
  const [selected, setSelected] = useState(lastRun);
  const gate = gates[selected];

  return (
    <div className={styles.gateExplorer}>
      {/* The title sits in the left column, so it shares a row with the selected gate's heading. */}
      <div className={styles.gateList}>
        <div className={styles.gateHead}>
          <h2 className={styles.sectionTitle}>Checks</h2>
        </div>
        <Stepper
          orientation="vertical"
          label="Checks, in order"
          current={current}
          completeLabel="Passed every check"
          onStepSelect={setSelected}
          selected={selected}
          intro
          steps={gates.map((g) => ({
            id: g.key,
            label: g.label,
            description: g.status === "not_run" ? "Not run" : g.status === "passed" ? "Passed" : undefined,
            error: g.status === "failed" ? reason ?? "Failed" : undefined,
          }))}
        />
      </div>
      <div className={styles.gateDetail}>
        <div className={styles.gateHead}>
          <h3 className={styles.sectionTitle}>
            {gate.label}
          </h3>
          {gate.status === "passed" ? (
            <Badge tone="success" dot>Passed</Badge>
          ) : gate.status === "failed" ? (
            <Badge tone="danger" dot>Failed</Badge>
          ) : (
            <Badge tone="neutral">Not run</Badge>
          )}
        </div>
        <p className={styles.meta}>
          Click a check on the left to see what it recorded. Long lists are cut short here; the full record is in the
          task&apos;s validation_report.json.
        </p>
        <JsonExplorer
          key={gate.key}
          data={(gate.record ?? { note: "This check did not run." }) as JsonValue}
          rootName={gate.key}
          defaultDepth={2}
          title={`What ${gate.label} recorded`}
          className="max-w-none"
        />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------- tabs */

const TAB_ICONS: Record<string, LucideIcon> = {
  instruction: FileTextIcon,
  patch: FileDiffIcon,
  tests: FlaskConicalIcon,
  mutation: BugIcon,
  harbor: ContainerIcon,
  solve: EyeOffIcon,
};

/** The open tab follows the URL hash (#tests, #mutation, …), so a tab can be linked to. */
export function TaskTabs({ tabs }: { tabs: { value: string; label: string; content: React.ReactNode }[] }) {
  const [value, setValue] = useState(tabs[0]?.value ?? "");
  // Fetch the code viewers in the background, so the Patch and Tests tabs open without a wait.
  useEffect(() => {
    if (!tabs.some((t) => t.value === "patch" || t.value === "tests")) return;
    const load = () => void importViewers().catch(() => {});
    if (typeof requestIdleCallback === "function") {
      const id = requestIdleCallback(load, { timeout: 4000 });
      return () => cancelIdleCallback(id);
    }
    const id = setTimeout(load, 2000);
    return () => clearTimeout(id);
  }, [tabs]);
  useEffect(() => {
    const fromHash = () => {
      const h = window.location.hash.slice(1);
      if (tabs.some((t) => t.value === h)) {
        setValue(h);
        requestAnimationFrame(() => document.getElementById("task-files")?.scrollIntoView({ block: "start" }));
      }
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [tabs]);
  const change = (v: string) => {
    setValue(v);
    history.replaceState(null, "", `#${v}`);
  };
  return (
    <Tabs value={value} onValueChange={change}>
      <div className={styles.taskTabBar}>
        <TabsList aria-label="Task files and checks">
          {tabs.map((t) => {
            const Icon = TAB_ICONS[t.value];
            return (
              <TabsTrigger key={t.value} value={t.value}>
                <span className={styles.taskTab}>
                  {Icon ? <Icon size={15} aria-hidden="true" /> : null}
                  {t.label}
                </span>
              </TabsTrigger>
            );
          })}
        </TabsList>
      </div>
      {tabs.map((t) => (
        <TabsContent key={t.value} value={t.value}>
          {t.content}
        </TabsContent>
      ))}
    </Tabs>
  );
}

/* ---------------------------------------------- patch and test files */

export const PatchView = dynamic(() => importViewers().then((m) => m.PatchView), {
  ssr: false,
  loading: () => <Skeleton lines={8} label="Loading the patch" />,
});
export const TestFiles = dynamic(() => importViewers().then((m) => m.TestFiles), {
  ssr: false,
  loading: () => <Skeleton lines={8} label="Loading the test files" />,
});

/** Requirement text marks code with backticks. */
const withCode = (text: string) => text.split(/`([^`]+)`/).map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part));

export function AcceptanceTable({ rows }: { rows: { id: string; text: string; tests: string[] }[] }) {
  return (
    // On phones it scrolls sideways as a table, with the requirement id staying put.
    <div className={`${styles.reqTable} ${styles.freezeOnPhone}`}>
      <SortableDataTable
        rows={rows.map((r) => ({ ...r, count: r.tests.length, testList: r.tests.join(", ") }))}
        rowKey="id"
        fold={false}
        caption="Requirements and the tests tagged with them"
        columns={[
          { key: "id", label: "ID", sortable: true, width: 110 },
          { key: "text", label: "What it asks for", render: (_, r) => <span>{withCode(r.text)}</span> },
          { key: "count", label: "Tests", numeric: true, sortable: true, width: 80 },
          {
            key: "testList",
            label: "Tests for it",
            render: (_, r) => (
              <span className={styles.testNames}>
                {r.tests.length ? r.tests.map((name) => <span key={name}>{name}</span>) : "None"}
              </span>
            ),
          },
        ]}
      />
    </div>
  );
}

/* --------------------------------------------------------- mutation */

export function MutationTable({ rows }: { rows: { id: string; desc: string; killed: boolean }[] }) {
  return (
    // On phones it scrolls sideways as a table. The bug id column is too wide to freeze there.
    <div className={`${styles.tableBare} ${styles.bugTable}`} style={{ "--table-min": "720px" } as React.CSSProperties}>
      <SortableDataTable
        rows={rows}
        rowKey="id"
        fold={false}
        caption="Planted bugs and whether the tests caught them"
        itemName={{ one: "bug", other: "bugs" }}
        columns={[
          { key: "id", label: "Bug", sortable: true, width: 220 },
          { key: "desc", label: "What it breaks" },
          {
            key: "killed",
            label: "Caught",
            sortable: true,
            width: 110,
            render: (v) => (v ? <Badge tone="success" dot>Caught</Badge> : <Badge color="sky" dot>Missed</Badge>),
          },
        ]}
      />
    </div>
  );
}

export function JsonBlock({ data, label, name }: { data: unknown; label: string; name: string }) {
  return <JsonExplorer data={(data ?? null) as JsonValue} rootName={name} title={label} className="max-w-none" />;
}

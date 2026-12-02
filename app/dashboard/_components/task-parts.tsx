"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { File, FileDiff } from "@pierre/diffs/react";
import { parsePatchFiles } from "@pierre/diffs";
import { Badge } from "@/components/arc/badge/badge";
import { JsonViewer } from "@/components/arc/json-viewer/json-viewer";
import SegmentedControl from "@/components/arc/segmented-control/segmented-control";
import { Skeleton } from "@/components/arc/skeleton/skeleton";
import { SortableDataTable } from "@/components/arc/sortable-data-table/sortable-data-table";
import { Stepper } from "@/components/arc/stepper/stepper";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/arc/tabs/tabs";
import styles from "../dashboard.module.css";

/** The diff and code viewers measure the page, so they render after mount. */
const noSubscribe = () => () => {};
function useMounted() {
  return useSyncExternalStore(noSubscribe, () => true, () => false);
}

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
      <Stepper
        orientation="vertical"
        label="Gates in pipeline order"
        current={current}
        completeLabel="Every gate passed"
        onStepSelect={setSelected}
        steps={gates.map((g) => ({
          id: g.key,
          label: g.label,
          description: g.status === "not_run" ? "Not run" : g.status === "passed" ? "Passed" : undefined,
          error: g.status === "failed" ? reason ?? "Failed" : undefined,
        }))}
      />
      <div className={styles.stack}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <h3 className={styles.sectionTitle} style={{ margin: 0 }}>
            {gate.label}
          </h3>
          {gate.status === "passed" ? (
            <Badge tone="success" dot>Passed</Badge>
          ) : gate.status === "failed" ? (
            <Badge tone="danger" dot>Failed</Badge>
          ) : (
            <Badge tone="neutral">Not run</Badge>
          )}
          {selected !== lastRun ? (
            <button type="button" className={styles.textButton} onClick={() => setSelected(lastRun)}>
              {failedAt >= 0 ? "Back to the failing gate" : "Back to the last gate"}
            </button>
          ) : null}
        </div>
        <p className={styles.meta}>
          Click a passed gate on the left to see what it recorded. Long lists are shortened here; the full record is in
          the task&apos;s validation_report.json.
        </p>
        <JsonViewer
          key={gate.key}
          data={gate.record ?? { note: "This gate did not run." }}
          rootName={gate.key}
          defaultExpandDepth={2}
          maxHeight={460}
          label={`Evidence for ${gate.label}`}
        />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------- tabs */

export function TaskTabs({ tabs }: { tabs: { value: string; label: string; content: React.ReactNode }[] }) {
  return (
    <Tabs defaultValue={tabs[0]?.value}>
      <TabsList aria-label="Task files and checks">
        {tabs.map((t) => (
          <TabsTrigger key={t.value} value={t.value}>
            {t.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {tabs.map((t) => (
        <TabsContent key={t.value} value={t.value}>
          <div style={{ paddingTop: 20 }}>{t.content}</div>
        </TabsContent>
      ))}
    </Tabs>
  );
}

/* ------------------------------------------------------------ patch */

export function PatchView({ patch }: { patch: string }) {
  const mounted = useMounted();
  const [style, setStyle] = useState<"split" | "unified">("split");
  const files = useMemo(() => parsePatchFiles(patch).flatMap((p) => p.files), [patch]);

  return (
    <div className={styles.stack}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <p className={styles.meta}>
          reference.patch · {files.length} file{files.length === 1 ? "" : "s"} · read only
        </p>
        <SegmentedControl
          label="Diff layout"
          value={style}
          onValueChange={(v) => setStyle(v as "split" | "unified")}
          options={[
            { value: "split", label: "Split" },
            { value: "unified", label: "Unified" },
          ]}
        />
      </div>
      {mounted ? (
        files.map((f, i) => (
          <FileDiff key={`${f.name}-${i}`} fileDiff={f} options={{ diffStyle: style, themeType: "light" }} />
        ))
      ) : (
        <Skeleton lines={8} label="Loading the patch" />
      )}
    </div>
  );
}

/* ------------------------------------------------------------ tests */

export function TestFiles({ files }: { files: { name: string; contents: string }[] }) {
  const mounted = useMounted();
  if (!mounted) return <Skeleton lines={8} label="Loading the test files" />;
  return (
    <div className={styles.stack}>
      {files.map((f) => (
        <File key={f.name} file={{ name: f.name, contents: f.contents }} options={{ themeType: "light" }} />
      ))}
    </div>
  );
}

export function AcceptanceTable({ rows }: { rows: { id: string; text: string; tests: string[] }[] }) {
  return (
    <SortableDataTable
      rows={rows.map((r) => ({ ...r, count: r.tests.length, testList: r.tests.join(", ") }))}
      rowKey="id"
      caption="Requirements and the tests tagged with them"
      columns={[
        { key: "id", label: "Requirement", sortable: true, width: 110 },
        { key: "text", label: "What it asks for" },
        { key: "count", label: "Tests", numeric: true, sortable: true, width: 80 },
        {
          key: "testList",
          label: "Tagged tests",
          render: (_, r) => (
            <span style={{ fontFamily: "ui-monospace, monospace", fontSize: "var(--text-xs)" }}>
              {r.tests.length ? r.tests.join(", ") : "None"}
            </span>
          ),
        },
      ]}
    />
  );
}

/* --------------------------------------------------------- mutation */

export function MutationTable({ rows }: { rows: { id: string; desc: string; killed: boolean }[] }) {
  return (
    <SortableDataTable
      rows={rows}
      rowKey="id"
      caption="Mutants and whether the tests caught them"
      itemName={{ one: "mutant", other: "mutants" }}
      columns={[
        { key: "id", label: "Mutant", sortable: true, width: 220 },
        { key: "desc", label: "What it breaks" },
        {
          key: "killed",
          label: "Caught",
          sortable: true,
          width: 110,
          render: (v) => (v ? <Badge tone="success" dot>Caught</Badge> : <Badge tone="danger" dot>Survived</Badge>),
        },
      ]}
    />
  );
}

export function JsonBlock({ data, label, name }: { data: unknown; label: string; name: string }) {
  return <JsonViewer data={data} rootName={name} defaultExpandDepth={1} maxHeight={360} label={label} />;
}

"use client";

/**
 * Diff and file viewers for the task page, loaded on demand by task-parts.tsx
 * (they pull in @pierre/diffs). Both measure the page, so they render after mount.
 */
import { useMemo, useState, useSyncExternalStore } from "react";
import { File, FileDiff } from "@pierre/diffs/react";
import { parsePatchFiles } from "@pierre/diffs";
import { Columns2Icon, FileDiffIcon, LockIcon, Rows3Icon } from "lucide-react";
import { CopyButton } from "@/components/arc/copy-button/copy-button";
import SegmentedControl from "@/components/arc/segmented-control/segmented-control";
import { Skeleton } from "@/components/arc/skeleton/skeleton";
import styles from "../dashboard.module.css";
import { useDarkMode } from "./theme";

const noSubscribe = () => () => {};
function useMounted() {
  return useSyncExternalStore(noSubscribe, () => true, () => false);
}

export function PatchView({ patch }: { patch: string }) {
  const mounted = useMounted();
  const [style, setStyle] = useState<"split" | "unified">("split");
  const theme = useDarkMode() ? "dark" : "light";
  const files = useMemo(() => parsePatchFiles(patch).flatMap((p) => p.files), [patch]);
  const hunks = files.flatMap((f) => f.hunks);
  const added = hunks.reduce((n, h) => n + h.additionLines, 0);
  const removed = hunks.reduce((n, h) => n + h.deletionLines, 0);

  return (
    <div className={styles.patchView}>
      <div className={styles.patchBar}>
        <span className={styles.patchName}>
          <FileDiffIcon size={16} aria-hidden="true" />
          reference.patch
        </span>
        <span className={styles.patchStats}>
          <span className={styles.patchAdded}>
            +{added}
            <span className={styles.srOnly}> lines added</span>
          </span>
          <span className={styles.patchRemoved}>
            −{removed}
            <span className={styles.srOnly}> lines removed</span>
          </span>
        </span>
        <span className={styles.patchNote}>
          {files.length} file{files.length === 1 ? "" : "s"}
        </span>
        <span className={styles.patchNote}>
          <LockIcon size={12} aria-hidden="true" />
          Read only
        </span>
        <div className={styles.patchActions}>
          <SegmentedControl
            label="Diff layout"
            value={style}
            onValueChange={(v) => setStyle(v as "split" | "unified")}
            options={[
              { value: "split", label: "Split", icon: <Columns2Icon size={14} aria-hidden="true" /> },
              { value: "unified", label: "Unified", icon: <Rows3Icon size={14} aria-hidden="true" /> },
            ]}
          />
          <CopyButton label="Copy patch" value={patch} iconOnly />
        </div>
      </div>
      {mounted ? (
        files.map((f, i) => (
          <FileDiff key={`${f.name}-${i}`} fileDiff={f} options={{ diffStyle: style, themeType: theme }} />
        ))
      ) : (
        <Skeleton lines={8} label="Loading the patch" />
      )}
    </div>
  );
}

/* ------------------------------------------------------------ tests */

/* On phones the file name starts on the same line as the requirements table's first column. */
const testFileCss = "@media (max-width: 620px) { [data-diffs-header='default'] { padding-inline: 12px; } }";

export function TestFiles({ files }: { files: { name: string; contents: string }[] }) {
  const mounted = useMounted();
  const theme = useDarkMode() ? "dark" : "light";
  if (!mounted) return <Skeleton lines={8} label="Loading the test files" />;
  return (
    <div className={styles.stack}>
      {files.map((f) => (
        <div key={f.name} className={styles.testFile}>
          <File file={{ name: f.name, contents: f.contents }} options={{ themeType: theme, unsafeCSS: testFileCss }} />
        </div>
      ))}
    </div>
  );
}

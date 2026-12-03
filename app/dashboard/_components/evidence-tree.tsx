"use client";

import { FileTree, useFileTree, type FileTreePreloadedData } from "@pierre/trees/react";
import { evidenceTreeOptions } from "./evidence-tree-options";
import { useDarkMode } from "./theme";

/** The evidence/ folder, on @pierre/trees. The tree lives in a shadow root, so it takes Arc's tokens as overrides. */
export function EvidenceTree({ paths, preloadedData }: { paths: string[]; preloadedData: FileTreePreloadedData }) {
  const { model } = useFileTree(evidenceTreeOptions(paths));
  const dark = useDarkMode();

  return (
    <FileTree
      aria-label="Evidence folder"
      model={model}
      preloadedData={preloadedData}
      style={
        {
          height: 328,
          colorScheme: dark ? "dark" : "light",
          "--trees-bg-override": "var(--surface)",
          "--trees-fg-override": "var(--foreground)",
          "--trees-fg-muted-override": "var(--text-muted)",
          "--trees-bg-muted-override": "var(--surface-muted)",
          "--trees-selected-bg-override": "var(--surface-muted)",
          "--trees-border-color-override": "var(--border)",
          "--trees-search-bg-override": "var(--surface)",
          "--trees-font-family-override": "var(--font-body)",
          "--trees-padding-inline-override": "0px",
        } as React.CSSProperties
      }
    />
  );
}

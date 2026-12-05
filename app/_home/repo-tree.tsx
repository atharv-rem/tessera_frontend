"use client";

import { FileTree, useFileTree } from "@pierre/trees/react";
import { useLayoutEffect, useRef, type CSSProperties } from "react";
import { repoTreeOptions } from "./repo-tree-options";

/*
 * The live, clickable file tree of the hero's repo window. It is its own chunk,
 * loaded by repo-window.tsx once the browser is idle (or the tree is touched),
 * so the tree library stays off the page's first load. Until then the window
 * shows the same tree as server-rendered HTML. It renders fresh into a new host
 * in place of that copy, in one commit, so the swap doesn't show.
 */
export default function RepoTree({ onOpen, style }: { onOpen: (path: string) => void; style: CSSProperties }) {
  // The model keeps the callback it was made with, so it calls through a ref.
  const latest = useRef(onOpen);
  useLayoutEffect(() => {
    latest.current = onOpen;
  });
  const { model } = useFileTree({
    ...repoTreeOptions,
    onSelectionChange: (paths) => {
      const last = paths.at(-1);
      if (last) latest.current(last);
    },
  });
  return <FileTree id={repoTreeOptions.id} aria-label="Tessera repository files" model={model} style={style} />;
}

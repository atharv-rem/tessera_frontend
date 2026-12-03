import type { FileTreeOptions } from "@pierre/trees";

/** Shared by the server preload and the client model: the two must match for hydration. */
export const evidenceTreeOptions = (paths: readonly string[]): FileTreeOptions => ({
  id: "evidence-folder",
  paths,
  density: "compact",
  initialExpansion: "closed",
  initialVisibleRowCount: 12,
  search: true,
});

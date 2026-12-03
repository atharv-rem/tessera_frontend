import type { FileTreeOptions } from "@pierre/trees";
import manifest from "@/data/repo-window.json";

/* The site hides scrollbars everywhere (globals.css), but that rule stops at a
   shadow root, so the tree and the code view are told again. */
export const HIDE_SCROLLBARS = `
  * { scrollbar-width: none !important; }
  ::-webkit-scrollbar { display: none !important; }
`;

/** The repo files the hero window shows, saved by scripts/sync-repo-window.mjs. */
export const repoFiles: Record<string, string> = Object.fromEntries(manifest.files.map((f) => [f.path, f.src]));

/** Opened when the page loads. */
export const FIRST_FILE = "factory/gates.py";

/** Shared by the server preload and the client model: the two must match for hydration. */
export const repoTreeOptions: FileTreeOptions = {
  id: "hero-repo-tree",
  paths: manifest.files.map((f) => f.path),
  density: "compact",
  icons: { set: "complete", colored: true },
  initialExpandedPaths: ["factory/"],
  initialSelectedPaths: [FIRST_FILE],
  initialVisibleRowCount: 24,
  search: true,
  // One 8px inset (7px on top, plus the input's own 1px margin) around the search box and the row highlights, so both span
  // the panel evenly. The top inset also keeps the search box level with the
  // editor's tabs. The scrollbar gutter is dropped: scrollbars are hidden, and
  // its reserved space would make the right side wider than the left.
  unsafeCSS: `
    [data-file-tree-search-container] { padding: 7px 8px 0; }
    [data-file-tree-virtualized-scroll] { padding-inline: 8px; scrollbar-gutter: auto; }
    [data-type="item"] { margin-inline: 0; }
    ${HIDE_SCROLLBARS}
  `,
};

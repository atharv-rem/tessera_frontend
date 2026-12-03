"use client";

import { File } from "@pierre/diffs/react";
import { FileTree, useFileTree, type FileTreePreloadedData } from "@pierre/trees/react";
import { XIcon } from "lucide-react";
import { useEffect, useState, type CSSProperties } from "react";
import { useDarkMode } from "../dashboard/_components/theme";
import { FileIcon } from "./file-icon";
import { FIRST_FILE, HIDE_SCROLLBARS, repoFiles, repoTreeOptions } from "./repo-tree-options";

/*
 * A window onto the Tessera repo, after the hero demo on trees.software:
 * the file tree on the left, the files you open as tabs on the right, and
 * the open file's code below them. Code is fetched when a file is first
 * opened. Both libraries render in shadow roots, so they are coloured
 * through their override properties.
 */

/* The --win-* colours come from .repo-window in globals.css, one set per theme. */
const treeStyle = {
  height: "100%",
  colorScheme: "inherit",
  borderRadius: 12,
  "--trees-bg-override": "transparent",
  "--trees-bg-muted-override": "var(--win-hover)",
  "--trees-fg-override": "var(--win-fg)",
  "--trees-fg-muted-override": "var(--win-muted)",
  "--trees-selected-bg-override": "var(--win-selected)",
  "--trees-selected-fg-override": "var(--win-fg)",
  "--trees-selected-focused-border-color-override": "var(--win-focus)",
  "--trees-border-color-override": "var(--win-border)",
  "--trees-search-bg-override": "var(--win-field)",
  "--trees-input-bg-override": "var(--win-field)",
  "--trees-focus-ring-color-override": "var(--win-focus)",
  "--trees-font-family-override": "var(--font-figtree), sans-serif",
} as CSSProperties;

const codeStyle = {
  "--diffs-light-bg": "var(--win-code)",
  "--diffs-dark-bg": "var(--win-code)",
  "--diffs-font-size": "13px",
  "--diffs-line-height": "20px",
} as CSSProperties;

/* The code has no fill of its own (the window is see-through), so the line
   numbers scroll sideways with it: pinned, the code would show through them. */
const codeCSS = `[data-overflow=scroll] [data-gutter] { position: relative; } ${HIDE_SCROLLBARS}`;

const basename = (path: string) => path.slice(path.lastIndexOf("/") + 1);

/** Tabs are capped, as an editor would scroll them; the oldest closes first. */
const MAX_TABS = 6;

export function RepoWindow({ preloadedData, className }: { preloadedData: FileTreePreloadedData; className?: string }) {
  const [tabs, setTabs] = useState<string[]>([FIRST_FILE]);
  const [active, setActive] = useState<string | null>(FIRST_FILE);
  const [code, setCode] = useState<Record<string, string>>({});
  const theme = useDarkMode() ? "dark" : "light";

  const open = (path: string) => {
    if (!(path in repoFiles)) return; // a folder
    setTabs((t) => (t.includes(path) ? t : [...t, path].slice(-MAX_TABS)));
    setActive(path);
  };

  const { model } = useFileTree({
    ...repoTreeOptions,
    onSelectionChange: (paths) => {
      const last = paths.at(-1);
      if (last) open(last);
    },
  });

  const close = (path: string) => {
    const i = tabs.indexOf(path);
    const rest = tabs.filter((t) => t !== path);
    setTabs(rest);
    if (active === path) setActive(rest[Math.min(i, rest.length - 1)] ?? null);
  };

  const contents = active ? code[active] : undefined;
  useEffect(() => {
    if (!active || active in code) return;
    let live = true;
    fetch(repoFiles[active])
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
      .catch(() => "Could not load this file.")
      .then((text) => {
        if (live) setCode((c) => ({ ...c, [active]: text }));
      });
    return () => {
      live = false;
    };
  }, [active, code]);

  return (
    <div
      className={`repo-window flex flex-col overflow-hidden rounded-[18px] border border-(--win-border) bg-(--win-chrome) p-1.5 text-left text-(--win-fg) md:flex-row ${className ?? ""}`}
    >
      <aside className="h-[220px] shrink-0 rounded-xl bg-(--win-tree) md:h-auto md:w-[280px]">
        <FileTree
          aria-label="Tessera repository files"
          model={model}
          preloadedData={preloadedData}
          style={treeStyle}
        />
      </aside>

      <section className="flex min-h-0 min-w-0 flex-1 flex-col" aria-label="Open file">
        <div role="tablist" aria-label="Open files" className="flex h-10 shrink-0 items-center gap-1 overflow-x-auto px-2 pt-1">
          {tabs.map((path) => {
            const selected = path === active;
            return (
              <div
                key={path}
                className={`group relative flex h-7 max-w-[200px] shrink-0 items-center rounded-md text-xs font-medium transition-colors ${selected ? "bg-(--win-tab) text-(--win-fg) shadow-(--win-tab-shadow)" : "text-(--win-muted) hover:text-(--win-fg)"}`}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  title={path}
                  onClick={() => setActive(path)}
                  className="flex h-full min-w-0 cursor-pointer items-center gap-1.5 pr-7 pl-2.5"
                >
                  <FileIcon path={path} className="size-3.5 shrink-0" />
                  <span className="truncate">{basename(path)}</span>
                </button>
                <button
                  type="button"
                  aria-label={`Close ${basename(path)}`}
                  onClick={() => close(path)}
                  className="absolute right-1 flex size-5 cursor-pointer items-center justify-center rounded text-(--win-muted) opacity-0 transition-opacity group-hover:opacity-100 hover:bg-(--win-selected) hover:text-(--win-fg) focus-visible:opacity-100 [&>svg]:size-3"
                >
                  <XIcon />
                </button>
              </div>
            );
          })}
          {active && <span className="ml-auto hidden truncate pl-4 pr-1 text-xs text-(--win-faint) lg:block">{active}</span>}
        </div>

        <div className="min-h-0 flex-1 overflow-auto rounded-xl bg-(--win-code)" role="tabpanel">
          {active && contents !== undefined ? (
            <File
              file={{ name: basename(active), contents }}
              options={{ themeType: theme, disableFileHeader: true, unsafeCSS: codeCSS }}
              style={codeStyle}
            />
          ) : (
            <p className="p-4 text-xs text-(--win-faint)">{active ? "Loading…" : "Open a file from the tree."}</p>
          )}
        </div>
      </section>
    </div>
  );
}

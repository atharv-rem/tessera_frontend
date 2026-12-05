"use client";

import dynamic from "next/dynamic";
import { preloadFileTree } from "@pierre/trees/ssr";
import { PanelLeftIcon, RotateCcwIcon, SquareTerminalIcon, XIcon } from "lucide-react";
import { useCallback, useEffect, useState, type ComponentType, type CSSProperties } from "react";
import { useDarkMode } from "../dashboard/_components/theme";
import type { RepoFileIcons } from "./file-icon";
import { RepoTerminal } from "./repo-terminal";
import { FIRST_FILE, HIDE_SCROLLBARS, repoFiles, repoTreeOptions } from "./repo-tree-options";

/*
 * A window onto the Tessera repo, after the hero demo on trees.software:
 * the file tree on the left, the files you open as tabs on the right, and
 * the open file's code below them. The first tab is a terminal that replays
 * a Tessera session. Code is fetched when a file is first opened. Both libraries render in
 * shadow roots, so they are coloured through their override properties.
 */

/* The --win-* colours come from .repo-window in globals.css, one set per theme.
   The first two are what FileTree sets on its host for the compact density;
   the server-rendered copy (StaticTree) needs them too. */
const treeStyle = {
  "--trees-item-height": "24px",
  "--trees-density-override": 0.8,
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

/* The code viewer and its highlighter are only needed once a file is opened
   (the terminal is shown first), so they load then, not with the page. */
const File = dynamic(() => import("@pierre/diffs/react").then((m) => m.File), {
  ssr: false,
  loading: () => <p className="p-4 text-xs text-(--win-faint)">Loading…</p>,
});

/*
 * The tree as HTML, for the first paint. Computed on the server only: in the
 * browser the branch is dropped at build time, and the shadow root is already
 * in the page, so its ~110 kB of markup isn't also sent in the RSC payload.
 */
const TREE_HTML = typeof window === "undefined" ? preloadFileTree(repoTreeOptions).shadowHtml : "";

/**
 * The server-rendered tree, shown until the live one (repo-tree.tsx) loads: the
 * same host element FileTree renders, holding its declarative shadow root. It
 * looks the same, and React never touches the shadow root, so it survives
 * hydration as it is.
 */
function StaticTree() {
  return (
    <TreeHost id={repoTreeOptions.id} aria-label="Tessera repository files" style={treeStyle} suppressHydrationWarning>
      {TREE_HTML ? <template {...{ shadowrootmode: "open" }} dangerouslySetInnerHTML={{ __html: TREE_HTML }} /> : null}
    </TreeHost>
  );
}

/* FileTree's custom element, typed as the block element it behaves as. */
const TreeHost = "file-tree-container" as unknown as "div";

type LiveTree = ComponentType<{ onOpen: (path: string) => void; style: CSSProperties }>;

/** Tailwind's md: where the tree is on show beside the editor, not behind a toggle. */
const WIDE = "(min-width: 48rem)";

const basename = (path: string) => path.slice(path.lastIndexOf("/") + 1);

/** A file's icon in its tab, from the set the server resolved (file-icon.tsx). */
function FileIcon({ icons, path, className }: { icons: RepoFileIcons; path: string; className?: string }) {
  const icon = icons.icons[icons.byPath[path]];
  if (!icon) return null;
  return (
    <svg
      aria-hidden
      viewBox={icon.viewBox}
      fill="currentColor"
      className={className}
      style={{ color: icon.color }}
      dangerouslySetInnerHTML={{ __html: icon.body }}
    />
  );
}

/** Tabs are capped, as an editor would scroll them; the oldest closes first. */
const MAX_TABS = 6;

/** The terminal's tab: open first, beside the files, and never closed. */
const TERMINAL = "terminal:bash";

export function RepoWindow({ icons, className }: { icons: RepoFileIcons; className?: string }) {
  const [tabs, setTabs] = useState<string[]>([FIRST_FILE]);
  const [active, setActive] = useState<string | null>(TERMINAL);
  const [replays, setReplays] = useState(0); // bumped by the terminal's replay button
  const [code, setCode] = useState<Record<string, string>>({});
  const [treeOpen, setTreeOpen] = useState(false); // below md the tree hides behind a toggle
  const theme = useDarkMode() ? "dark" : "light";

  const open = (path: string) => {
    if (!(path in repoFiles)) return; // a folder
    setTabs((t) => (t.includes(path) ? t : [...t, path].slice(-MAX_TABS)));
    setActive(path);
    setTreeOpen(false);
  };

  /*
   * The live tree and its library load after the page: when the browser is
   * idle on a wide screen, or as soon as the tree is pointed at, focused or
   * (on a phone, where it hides behind a toggle) opened. A phone that never
   * opens it never downloads it.
   */
  const [Tree, setTree] = useState<LiveTree | null>(null);
  const loadTree = useCallback(() => {
    void import("./repo-tree").then((m) => setTree(() => m.default));
  }, []);
  useEffect(() => {
    if (!window.matchMedia(WIDE).matches) return;
    // Safari has no requestIdleCallback; there a short timeout stands in.
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(loadTree, { timeout: 3000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(loadTree, 1500);
    return () => window.clearTimeout(id);
  }, [loadTree]);

  const close = (path: string) => {
    const i = tabs.indexOf(path);
    const rest = tabs.filter((t) => t !== path);
    setTabs(rest);
    if (active === path) setActive(rest[Math.min(i, rest.length - 1)] ?? null);
  };

  const showTerminal = active === TERMINAL;
  const contents = active && !showTerminal ? code[active] : undefined;
  useEffect(() => {
    if (!active || active === TERMINAL || active in code) return;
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
      className={`repo-window relative flex overflow-hidden rounded-[18px] border border-(--win-border) bg-(--win-chrome) p-1.5 text-left text-(--win-fg) ${className ?? ""}`}
    >
      {/* Full height beside the editor; below md, a panel over it that the
          tab strip's toggle opens. */}
      <aside
        id="repo-window-tree"
        onPointerEnter={Tree ? undefined : loadTree}
        onFocus={Tree ? undefined : loadTree}
        className={`${treeOpen ? "absolute inset-1.5 z-20 bg-(--win-chrome) shadow-xl max-md:pb-(--win-foot) backdrop-blur-md" : "hidden"} rounded-xl md:static md:block md:w-[280px] md:shrink-0 md:bg-(--win-tree) md:shadow-none md:backdrop-blur-none`}
      >
        {Tree ? <Tree onOpen={open} style={treeStyle} /> : <StaticTree />}
      </aside>

      {/* --win-foot is the part of the window the next section covers (see
          .hero-window): the terminal ends above it, so its newest line shows. */}
      <section className="flex min-h-0 min-w-0 flex-1 flex-col pb-(--win-foot)" aria-label="Open file">
        {/* A group, not a tablist: the strip also holds the tree toggle, each
            file's close button and the replay button, and a tablist may only
            contain tabs. The file or terminal on show is marked aria-current. */}
        <div role="group" aria-label="Open files" className="flex h-10 shrink-0 items-center gap-1 overflow-x-auto px-2 pt-1">
          <button
            type="button"
            onPointerDown={Tree ? undefined : loadTree}
            onClick={() => {
              setTreeOpen((o) => !o);
              if (!Tree) loadTree();
            }}
            aria-label={treeOpen ? "Hide files" : "Show files"}
            aria-expanded={treeOpen}
            aria-controls="repo-window-tree"
            className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-(--win-muted) hover:bg-(--win-selected) hover:text-(--win-fg) md:hidden [&>svg]:size-4"
          >
            <PanelLeftIcon />
          </button>
          <button
            type="button"
            aria-current={showTerminal ? "true" : undefined}
            title="Terminal"
            onClick={() => setActive(TERMINAL)}
            className={`flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors ${showTerminal ? "bg-(--win-tab) text-(--win-fg) shadow-(--win-tab-shadow)" : "text-(--win-muted) hover:text-(--win-fg)"}`}
          >
            <SquareTerminalIcon className="size-3.5 shrink-0 text-(--term-accent)" />
            Terminal
          </button>
          {tabs.map((path) => {
            const selected = path === active;
            return (
              <div
                key={path}
                className={`group relative flex h-7 max-w-[200px] shrink-0 items-center rounded-md text-xs font-medium transition-colors ${selected ? "bg-(--win-tab) text-(--win-fg) shadow-(--win-tab-shadow)" : "text-(--win-muted) hover:text-(--win-fg)"}`}
              >
                <button
                  type="button"
                  aria-current={selected ? "true" : undefined}
                  title={path}
                  onClick={() => setActive(path)}
                  className="flex h-full min-w-0 cursor-pointer items-center gap-1.5 pr-7 pl-2.5"
                >
                  <FileIcon icons={icons} path={path} className="size-3.5 shrink-0" />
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
          {showTerminal ? (
            <>
              <span className="ml-auto hidden pl-4 pr-1 text-xs text-(--win-faint) sm:block">bash</span>
              <button
                type="button"
                onClick={() => setReplays((r) => r + 1)}
                aria-label="Replay terminal session"
                title="Replay"
                className="ml-auto flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-(--win-muted) hover:bg-(--win-selected) hover:text-(--win-fg) sm:ml-0 [&>svg]:size-3.5"
              >
                <RotateCcwIcon />
              </button>
            </>
          ) : (
            active && <span className="ml-auto hidden truncate pl-4 pr-1 text-xs text-(--win-faint) lg:block">{active}</span>
          )}
        </div>

        {/* The terminal stays mounted behind the code, so it keeps its place
            (paused, as it is out of view) while a file is open. */}
        <div className={`min-h-0 flex-1 overflow-hidden rounded-xl bg-(--win-code) ${showTerminal ? "" : "hidden"}`}>
          <RepoTerminal replays={replays} />
        </div>
        <div className={`min-h-0 flex-1 overflow-auto rounded-xl bg-(--win-code) ${showTerminal ? "hidden" : ""}`}>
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

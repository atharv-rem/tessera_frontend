"use client";

/**
 * The search palette and the shortcuts dialog. Loaded on demand by
 * command-palette.tsx, so Radix Dialog and the search index stay out of the
 * first page load.
 */
import * as Dialog from "@radix-ui/react-dialog";
import { useRouter } from "next/navigation";
import { Suspense, use, useEffect, useId, useMemo, useRef, useState } from "react";
import type { SearchItem } from "../_lib/search-index";

const SHORTCUTS: [string[], string][] = [
  [["⌘", "K"], "Search (Ctrl K on Windows and Linux)"],
  [["/"], "Search"],
  [["↑", "↓"], "Move through results"],
  [["Enter"], "Open the result"],
  [["Esc"], "Close"],
  [["j"], "Next task (on a task page)"],
  [["k"], "Previous task (on a task page)"],
  [["?"], "This list"],
];

let index: Promise<SearchItem[]> | null = null;
/** The search index, fetched once from the prerendered /dashboard/search.json. */
export function loadSearchIndex(): Promise<SearchItem[]> {
  index ??= fetch("/dashboard/search.json")
    .then((r) => (r.ok ? (r.json() as Promise<SearchItem[]>) : Promise.reject(new Error(`search.json: ${r.status}`))))
    .catch((err) => {
      index = null; // let the next open try again
      throw err;
    });
  return index;
}

function score(item: SearchItem, words: string[]): number {
  const label = item.label.toLowerCase();
  const all = `${label} ${item.hint.toLowerCase()}`;
  let s = 0;
  for (const w of words) {
    if (!all.includes(w)) return -1;
    s += label.startsWith(w) ? 3 : label.includes(w) ? 2 : 1;
  }
  return s;
}

const panel =
  "fixed top-[12vh] left-1/2 z-50 w-[min(640px,calc(100vw-24px))] -translate-x-1/2 overflow-hidden rounded-lg border border-border bg-popover text-popover-foreground shadow-2xl outline-none";
const overlay = "fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px]";
const kbd = "inline-flex min-w-6 items-center justify-center rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground";
const searchInput =
  "h-12 w-full border-b border-border bg-transparent px-4 text-[15px] outline-none placeholder:text-muted-foreground";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  help: boolean;
  onHelpChange: (open: boolean) => void;
};

export default function PaletteDialogs({ open, onOpenChange, help, onHelpChange }: Props) {
  return (
    <>
      <Dialog.Root open={open} onOpenChange={onOpenChange}>
        <Dialog.Portal>
          <Dialog.Overlay className={overlay} />
          <Dialog.Content className={panel} aria-describedby={undefined}>
            <Dialog.Title className="sr-only">Search the dashboard</Dialog.Title>
            <Suspense
              fallback={
                <>
                  <input disabled aria-label="Search tasks, pages and files" placeholder="Loading the search index…" className={searchInput} />
                  <p className="px-3 py-6 text-center text-sm text-muted-foreground">Loading…</p>
                </>
              }
            >
              <Search onPick={() => onOpenChange(false)} />
            </Suspense>
            <div className="flex items-center gap-3 border-t border-border px-4 py-2 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <kbd className={kbd}>↑</kbd>
                <kbd className={kbd}>↓</kbd> move
              </span>
              <span className="flex items-center gap-1">
                <kbd className={kbd}>Enter</kbd> open
              </span>
              <span className="flex items-center gap-1">
                <kbd className={kbd}>Esc</kbd> close
              </span>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <Dialog.Root open={help} onOpenChange={onHelpChange}>
        <Dialog.Portal>
          <Dialog.Overlay className={overlay} />
          <Dialog.Content className={`${panel} w-[min(420px,calc(100vw-24px))] p-5`} aria-describedby={undefined}>
            <Dialog.Title className="mb-3 text-base font-medium">Keyboard shortcuts</Dialog.Title>
            <dl className="grid gap-2 text-sm">
              {SHORTCUTS.map(([keys, what]) => (
                <div key={what} className="flex items-center justify-between gap-4">
                  <dt className="text-muted-foreground">{what}</dt>
                  <dd className="flex shrink-0 gap-1">
                    {keys.map((k) => (
                      <kbd key={k} className={kbd}>
                        {k}
                      </kbd>
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
            <Dialog.Close className="mt-4 inline-flex h-9 w-full items-center justify-center rounded-md border border-border text-sm hover:bg-accent">
              Close
            </Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}

/** The input and results. Mounted each time the palette opens, so the query starts empty. */
function Search({ onPick }: { onPick: () => void }) {
  const items = use(loadSearchIndex());
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listId = useId();
  const listRef = useRef<HTMLUListElement>(null);

  const results = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return items.filter((i) => i.group !== "Files");
    return items
      .map((item, i) => ({ item, i, s: score(item, words) }))
      .filter((r) => r.s >= 0)
      .sort((a, b) => b.s - a.s || a.i - b.i)
      .slice(0, 40)
      .map((r) => r.item);
  }, [items, query]);

  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  // Prefetch the highlighted result, so Enter navigates without waiting.
  const activeHref = results[active]?.href;
  useEffect(() => {
    if (activeHref) router.prefetch(activeHref);
  }, [activeHref, router]);

  const go = (item: SearchItem | undefined) => {
    if (!item) return;
    onPick();
    router.push(item.href);
  };

  const onInputKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(results.length - 1, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      go(results[active]);
    }
  };

  return (
    <>
      <input
        autoFocus
        role="combobox"
        aria-expanded
        aria-controls={listId}
        aria-activedescendant={results[active] ? `${listId}-${active}` : undefined}
        aria-autocomplete="list"
        aria-label="Search tasks, pages and files"
        placeholder="Search tasks, pages and files…"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
        }}
        onKeyDown={onInputKey}
        className={searchInput}
      />
      <ul ref={listRef} id={listId} role="listbox" aria-label="Results" className="max-h-[min(420px,60vh)] overflow-y-auto p-2">
        {results.length === 0 && <li className="px-3 py-6 text-center text-sm text-muted-foreground">Nothing matches “{query}”.</li>}
        {results.map((item, i) => {
          const heading = i === 0 || results[i - 1].group !== item.group ? item.group : null;
          return (
            <li key={item.id} role="presentation">
              {heading && (
                <div role="presentation" className="px-3 pt-2 pb-1 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                  {heading}
                </div>
              )}
              <div
                id={`${listId}-${i}`}
                data-index={i}
                role="option"
                aria-selected={i === active}
                onMouseMove={() => setActive(i)}
                onClick={() => go(item)}
                className={`flex cursor-pointer flex-col gap-0.5 rounded-md px-3 py-2 ${i === active ? "bg-accent text-accent-foreground" : ""}`}
              >
                <span className={`truncate text-sm ${item.group === "Files" ? "font-mono text-[13px]" : ""}`}>{item.label}</span>
                <span className="truncate text-xs text-muted-foreground">{item.hint}</span>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}

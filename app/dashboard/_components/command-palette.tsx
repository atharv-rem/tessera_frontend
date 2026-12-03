"use client";

import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/** Opens the palette or the shortcuts dialog from anywhere (the sidebar buttons). */
export const openPalette = () => window.dispatchEvent(new CustomEvent("tessera:palette"));
export const openShortcuts = () => window.dispatchEvent(new CustomEvent("tessera:shortcuts"));

// The dialogs (Radix Dialog, the search UI) and the search index are loaded
// when the browser is idle, or on first open, not with the page.
const importDialogs = () => import("./palette-dialogs");
const PaletteDialogs = dynamic(importDialogs, { ssr: false });

function warmUp() {
  importDialogs()
    .then((m) => m.loadSearchIndex())
    .catch(() => {}); // retried on open
}

/** True when the key press is meant for a text field, not a shortcut. */
function typing(e: KeyboardEvent) {
  const el = e.target as HTMLElement | null;
  return !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
}

const taskOf = (pathname: string) => {
  const m = /^\/dashboard\/tasks\/([^/]+)/.exec(pathname);
  return m ? decodeURIComponent(m[1]) : null;
};

export function CommandPalette({ taskOrder }: { taskOrder: string[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [help, setHelp] = useState(false);
  // Mount the dialogs only once one has been asked for.
  const [wanted, setWanted] = useState(false);
  if ((open || help) && !wanted) setWanted(true);

  useEffect(() => {
    if (typeof requestIdleCallback === "function") {
      const id = requestIdleCallback(warmUp, { timeout: 4000 });
      return () => cancelIdleCallback(id);
    }
    const id = setTimeout(warmUp, 2000);
    return () => clearTimeout(id);
  }, []);

  // On a task page, prefetch the tasks j and k go to.
  const at = taskOrder.indexOf(taskOf(pathname) ?? "");
  const prev = at >= 0 ? taskOrder[at - 1] : undefined;
  const next = at >= 0 ? taskOrder[at + 1] : undefined;
  useEffect(() => {
    if (prev) router.prefetch(`/dashboard/tasks/${prev}`);
    if (next) router.prefetch(`/dashboard/tasks/${next}`);
  }, [prev, next, router]);

  // Keyboard shortcuts for the whole dashboard.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey || typing(e) || open || help) return;
      if (e.key === "/") {
        e.preventDefault();
        setOpen(true);
      } else if (e.key === "?") {
        e.preventDefault();
        setHelp(true);
      } else if (e.key === "j" || e.key === "k") {
        const to = e.key === "j" ? next : prev;
        if (to) router.push(`/dashboard/tasks/${to}`);
      }
    };
    const onPalette = () => setOpen(true);
    const onHelp = () => setHelp(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("tessera:palette", onPalette);
    window.addEventListener("tessera:shortcuts", onHelp);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("tessera:palette", onPalette);
      window.removeEventListener("tessera:shortcuts", onHelp);
    };
  }, [open, help, prev, next, router]);

  return wanted ? <PaletteDialogs open={open} onOpenChange={setOpen} help={help} onHelpChange={setHelp} /> : null;
}

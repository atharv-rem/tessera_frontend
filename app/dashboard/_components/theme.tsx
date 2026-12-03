"use client";

import { MoonIcon, SunIcon } from "lucide-react";
import { useEffect, useSyncExternalStore } from "react";
import { THEME_KEY as KEY } from "./theme-script";

/*
 * Dark mode for the whole site (dashboard and homepage). It sets the three
 * switches the reused components already read: `.dark` on <html> (shadcn
 * sidebar and dialogs, Bklit chart tokens, the homepage palette in
 * globals.css), data-theme="dark" on <html> (Arc's code block) and on each
 * [data-arc-root] (Arc's tokens).
 */

function apply(dark: boolean) {
  const html = document.documentElement;
  html.classList.toggle("dark", dark);
  if (dark) html.dataset.theme = "dark";
  else delete html.dataset.theme;
  document.querySelectorAll<HTMLElement>("[data-arc-root]").forEach((el) => {
    if (dark) el.dataset.theme = "dark";
    else delete el.dataset.theme;
  });
}

/** True while the dashboard is dark; re-renders when it changes. */
export function useDarkMode(): boolean {
  return useSyncExternalStore(
    (notify) => {
      const observer = new MutationObserver(notify);
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
      return () => observer.disconnect();
    },
    () => document.documentElement.classList.contains("dark"),
    () => false
  );
}

export function ThemeToggle({ className, onDone }: { className?: string; onDone?: () => void }) {
  // Read from <html>, which apply() and THEME_SCRIPT both set.
  const dark = useDarkMode();

  useEffect(() => {
    // Client-side navigation doesn't run THEME_SCRIPT, so apply the preference here too
    // (this also tags the .arc roots the new page rendered).
    apply(localStorage.getItem(KEY) === "dark");
  }, []);

  const toggle = () => {
    const next = !dark;
    apply(next);
    localStorage.setItem(KEY, next ? "dark" : "light");
    onDone?.();
  };

  const label = dark ? "Switch to light mode" : "Switch to dark mode";
  return (
    <button type="button" className={className} onClick={toggle} aria-pressed={dark} aria-label="Dark mode" title={label}>
      {dark ? <SunIcon /> : <MoonIcon />}
    </button>
  );
}

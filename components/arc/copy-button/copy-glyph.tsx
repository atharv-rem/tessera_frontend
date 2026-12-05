import type { CopyFeedbackState } from "../lib/use-copy-feedback";
import styles from "./copy-button.module.css";

/*
 * Plain CSS, no animation library, so a page can show a copy control without
 * loading one (the home page's run command). All three glyphs are stacked in
 * one cell and cross-fade on `data-state`; the tick draws itself with a
 * stroke-dashoffset animation. Transforms stay on the HTML layers, never inside
 * the SVG: Safari scales SVG groups around the wrong origin.
 */

function CopyIcon({ size }: { size: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="9" y="9" width="12" height="12" rx="2.5" />
    <path d="M5 15c-1.1 0-2-.9-2-2V5c0-1.1.9-2 2-2h8c1.1 0 2 .9 2 2" />
  </svg>;
}

/**
 * The glyph a copy control shows: the copy icon at rest; on success it fades and a tick is drawn in its place, on
 * failure a short alert mark. `pulse` redraws the tick when the same value is copied twice. `reduced` turns the
 * movement off (prefers-reduced-motion does too, in the stylesheet). Shared with the site's copy controls.
 */
export function CopyGlyph({ state, pulse = 0, size = 16, reduced = false }: { state: CopyFeedbackState; pulse?: number; size?: number; reduced?: boolean }) {
  return <span className={styles.glyph} style={{ width: size, height: size }} data-state={state} data-reduced={reduced || undefined} aria-hidden="true">
    <span className={styles.glyphLayer} data-on={state === "idle" || undefined}>
      <CopyIcon size={size} />
    </span>
    <span className={styles.glyphLayer} data-on={state === "copied" || undefined}>
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <path key={pulse} className={styles.tick} pathLength={1} d="M5 12.5l4.5 4.5L19 7.5" />
      </svg>
    </span>
    <span className={styles.glyphLayer} data-on={state === "error" || undefined}>
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9" /><path d="M12 7.5v5" /><path d="M12 16.2h.01" />
      </svg>
    </span>
  </span>;
}

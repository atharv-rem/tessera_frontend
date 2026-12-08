/**
 * Types for the terminal page, which replays the README's one-command check from a recorded log.
 * No server imports: the page's client component reads this too.
 */

/** The one recorded run the terminal page replays. */
export const TERMINAL_RUN = "verify_2026-12-02_main_f983ff4.log";

/** One step of the check, from an "=== [Ns] title" line of the log to the next. */
export type ReplayStep = {
  title: string;
  /** Seconds into the check when the step started, from the log. */
  startS: number;
  /** Until the next step started; null for the last one when the log has no end. */
  durationS: number | null;
  output: string[];
};

/** One clean-container log, split into steps. */
export type ReplayRun = {
  file: string;
  at: string;
  timeLogged: boolean;
  commit: string | null;
  /** Lines above the first step: notes added when the log was saved. */
  preamble: string[];
  steps: ReplayStep[];
  totalS: number | null;
  exitCode: number | null;
};

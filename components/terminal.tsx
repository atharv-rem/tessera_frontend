// Adapted from devl.dev "Terminal" (https://devl.dev/r/terminal.json): the window chrome and prompt, without the replay.
// Nothing types, spins or keeps time; the whole script is on screen at once. Arc tokens,
// an icon-only Copy button where Replay was, and shell syntax colours.

import { SquareTerminalIcon } from "lucide-react";
import { CopyButton } from "@/components/arc/copy-button/copy-button";
import { cn } from "@/lib/utils";

export interface TerminalProps {
  /** A shell script. `#` lines show as comments; a trailing `\` carries a command on to the next line. */
  script: string;
  title?: string;
  /** Directory the script starts in; the prompt follows its `cd` lines. */
  cwd?: string;
  /** Accessible name for the window. */
  label: string;
  className?: string;
}

type Line = { kind: "comment" | "command" | "continuation"; text: string; cwd: string; gap: boolean };

function parse(script: string, start: string) {
  const lines: Line[] = [];
  let cwd = start;
  let continued = false;
  let gap = false;
  for (const text of script.split(/\r?\n/)) {
    if (!text.trim()) {
      gap = true;
      continued = false;
      continue;
    }
    const kind: Line["kind"] = continued ? "continuation" : text.trimStart().startsWith("#") ? "comment" : "command";
    lines.push({ kind, text, cwd, gap });
    gap = false;
    continued = kind !== "comment" && text.endsWith("\\");
    const cd = kind === "command" ? /^cd\s+(\S+)\s*$/.exec(text)?.[1] : undefined;
    if (cd) cwd = /^[~/]/.test(cd) ? cd : `${cwd}/${cd}`;
  }
  return lines;
}

const SYNTAX = {
  command: "font-semibold text-violet-700 dark:text-violet-300",
  subcommand: "text-sky-700 dark:text-sky-300",
  flag: "text-amber-700 dark:text-amber-300",
  string: "text-emerald-700 dark:text-emerald-300",
  variable: "text-rose-600 dark:text-rose-300",
  url: "text-blue-600 underline decoration-blue-600/30 underline-offset-4 dark:text-blue-300",
  path: "text-teal-700 dark:text-teal-300",
  image: "text-pink-700 dark:text-pink-300",
  muted: "text-[var(--text-muted)]",
};

type Token = { text: string; kind?: keyof typeof SYNTAX };

/** Enough shell highlighting for a short script: programs, subcommands, flags, strings, variables, URLs, paths and images. */
function highlight(text: string, startsCommand: boolean): Token[] {
  let expectCommand = startsCommand;
  let expectSubcommand = false;
  return text.split(/("[^"]*"|'[^']*'|\s+)/).filter(Boolean).flatMap((part): Token[] => {
    if (/^\s+$/.test(part)) return [{ text: part }];
    if (expectCommand) {
      expectCommand = false;
      expectSubcommand = part === "git" || part === "docker";
      return [{ text: part, kind: "command" }];
    }
    if (part.startsWith('"')) {
      // Variables stand out inside double quotes.
      return part.split(/(\$\{?\w+\}?)/).filter(Boolean).map((p) => ({ text: p, kind: p.startsWith("$") ? "variable" : "string" }));
    }
    if (part.startsWith("'")) return [{ text: part, kind: "string" }];
    if (part === "\\") return [{ text: part, kind: "muted" }];
    if (part.startsWith("-")) return [{ text: part, kind: "flag" }];
    if (expectSubcommand) {
      expectSubcommand = false;
      return [{ text: part, kind: "subcommand" }];
    }
    if (part.startsWith("$")) return [{ text: part, kind: "variable" }];
    if (/^https?:\/\//.test(part)) return [{ text: part, kind: "url" }];
    if (/^(bash|sh)$/.test(part)) return [{ text: part, kind: "command" }];
    if (/[/~]/.test(part)) return [{ text: part, kind: "path" }];
    if (/^[\w.-]+:[\w.-]+$/.test(part)) return [{ text: part, kind: "image" }];
    return [{ text: part }];
  });
}

export function Terminal({ script, title = "bash", cwd = "~", label, className }: TerminalProps) {
  const lines = parse(script, cwd);

  return (
    <figure
      aria-label={label}
      className={cn(
        "m-0 flex w-full min-w-0 flex-col overflow-hidden rounded-[var(--radius-surface)] border border-[var(--border)] bg-[var(--surface)] text-sm text-[var(--foreground)]",
        className,
      )}
    >
      <div className="flex items-center gap-2 border-b border-[var(--border)] bg-[var(--surface-muted)] py-1 ps-3 pe-1">
        <SquareTerminalIcon aria-hidden="true" className="size-4 shrink-0 text-[var(--foreground)]" />
        <span className="min-w-0 flex-1 truncate font-mono text-xs text-[var(--text-muted)]">{title}</span>
        <CopyButton label="Copy code" value={script} iconOnly variant="plain" />
      </div>

      <div className="overflow-x-auto px-3 py-2 font-mono text-xs leading-5" tabIndex={0}>
        {lines.map((line, i) => (
          <div className={cn("whitespace-pre-wrap [overflow-wrap:anywhere]", line.gap && "mt-2")} key={i}>
            {line.kind === "command" && (
              <span className="select-none">
                <span className="font-medium text-sky-600 dark:text-sky-400">{line.cwd}</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400"> ❯ </span>
              </span>
            )}
            {line.kind === "comment" ? (
              <span className="italic text-[var(--text-muted)]">{line.text}</span>
            ) : (
              highlight(line.text, line.kind === "command").map((token, n) => (
                <span className={token.kind && SYNTAX[token.kind]} key={n}>
                  {token.text}
                </span>
              ))
            )}
          </div>
        ))}
      </div>
    </figure>
  );
}

/** Shell syntax colours shared by the static Terminal (components/terminal.tsx) and the dashboard's replay terminal. */

export const SYNTAX = {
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

export type Token = { text: string; kind?: keyof typeof SYNTAX };

/** Enough shell highlighting for a short script: programs, subcommands, flags, strings, variables, URLs, paths and images. */
export function highlight(text: string, startsCommand: boolean): Token[] {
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

/** Colours a recorded output line by what it reports. Shared by the replay terminal and the Tessera menu. */
export function outputTone(line: string) {
  if (/^=== \[/.test(line)) return "font-semibold text-sky-700 dark:text-sky-300";
  if (/^\s*✓|PASS\b|passed\b|ACCEPTED|CONTAINER-VERIFIED/.test(line)) return "text-emerald-700 dark:text-emerald-300";
  if (/^\s*✗|FAIL|failed\b|error/i.test(line) && !/0 failed|0 errors/.test(line)) return "text-rose-600 dark:text-rose-300";
  if (/^(WARNING|warning:|\[notice\])/.test(line)) return "text-amber-700 dark:text-amber-300";
  return undefined;
}

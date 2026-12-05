/*
 * The instruction sheet of "Inside one verified task". A server component, so
 * the markdown parser stays off the client: it is rendered at build time and
 * handed to the switcher (task-explorer.tsx). The other three sheets are built
 * in the browser from the raw files (task-sheets.tsx), only when shown.
 */
import type { ReactNode } from "react";
import ReactMarkdown from "react-markdown";

const line = "border-[#e4e4e7] dark:border-[#27272a]";

type Props = { children?: ReactNode };

const markdown = {
  // The sheet already shows the task's title above the file.
  h1: () => null,
  h2: ({ children }: Props) => <h5 className={`mt-6 border-t pt-4 text-[14px] font-semibold text-neutral-900 first:mt-0 ${line}`}>{children}</h5>,
  h3: ({ children }: Props) => <h6 className="mt-4 text-[13.5px] font-semibold text-neutral-900">{children}</h6>,
  p: ({ children }: Props) => <p className="mt-3">{children}</p>,
  ul: ({ children }: Props) => <ul className="mt-3 list-disc space-y-1.5 pl-5">{children}</ul>,
  ol: ({ children }: Props) => <ol className="mt-3 list-decimal space-y-1.5 pl-5">{children}</ol>,
  pre: ({ children }: Props) => <pre className={`mt-3 rounded-lg border p-3 whitespace-pre-wrap ${line}`}>{children}</pre>,
  code: ({ children }: Props) => <code className="rounded bg-black/[0.05] px-1 py-px font-mono text-[0.9em] break-words dark:bg-[#ffffff14]">{children}</code>,
};

export function InstructionView({ source }: { source: string }) {
  return (
    <div className="max-w-[78ch] px-5 py-5 text-[14px] leading-relaxed text-neutral-700 sm:px-7">
      <ReactMarkdown components={markdown}>{source}</ReactMarkdown>
    </div>
  );
}

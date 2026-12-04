import { BracesIcon, FileTextIcon, ListChecksIcon, type LucideIcon } from "lucide-react";
import { Children } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { Badge } from "@/components/arc/badge/badge";
import type { Candidate, GateKey } from "../_lib/tessera";
import { GATE_LABEL } from "../_lib/tessera";
import styles from "../dashboard.module.css";
import { IntentLink } from "./intent-link";

export function PageHeader({
  title,
  lede,
  meta,
  before,
  action,
  titleAction,
}: {
  title: string;
  lede?: React.ReactNode;
  meta?: React.ReactNode;
  before?: React.ReactNode;
  /** Sits beside the description. */
  action?: React.ReactNode;
  /** Sits at the far right, level with the title. */
  titleAction?: React.ReactNode;
}) {
  return (
    <header className={styles.header}>
      {before}
      {titleAction ? (
        <div className={styles.titleRow}>
          <h1 className={styles.title}>{title}</h1>
          <div className={styles.titleActions}>{titleAction}</div>
        </div>
      ) : (
        <h1 className={styles.title}>{title}</h1>
      )}
      {action ? (
        <div className={styles.ledeRow}>
          {lede ? <p className={styles.lede}>{lede}</p> : null}
          <div className={styles.ledeAction}>{action}</div>
        </div>
      ) : lede ? (
        <p className={styles.lede}>{lede}</p>
      ) : null}
      {meta ? <p className={styles.meta}>{meta}</p> : null}
    </header>
  );
}

export function Section({ title, children, id }: { title?: string; children: React.ReactNode; id?: string }) {
  return (
    <section className={styles.card} aria-label={title} id={id} style={id ? { scrollMarginTop: 16 } : undefined}>
      {title ? <h2 className={styles.sectionTitle}>{title}</h2> : null}
      {children}
    </section>
  );
}

export function StatusBadge({ status }: { status: Candidate["status"] }) {
  return status === "accepted" ? (
    <Badge tone="success" dot>Accepted</Badge>
  ) : (
    <Badge tone="danger" dot>Rejected</Badge>
  );
}

export const gateName = (key: GateKey | null) => (key ? GATE_LABEL[key] ?? key : "None");

/** Icons for the headings every task instruction has. */
const HEADING_ICONS: Record<string, LucideIcon> = {
  "Problem Description": FileTextIcon,
  "Acceptance Criteria": ListChecksIcon,
  Interface: BracesIcon,
};

const markdownComponents: Components = {
  // A rendered file sits inside a page that already has its h1, so its top heading drops a level.
  h1: ({ node: _node, ...props }) => <h2 data-level="1" {...props} />,
  h2: ({ node: _node, children, ...props }) => {
    const Icon = typeof children === "string" ? HEADING_ICONS[children] : undefined;
    return (
      <h2 {...props}>
        {Icon ? <Icon size={18} aria-hidden="true" /> : null}
        {children}
      </h2>
    );
  },
  // "- **AC1**: …" becomes a row with the id set apart from the text.
  li: ({ node, children, ...props }) => {
    const first = node?.children[0];
    const label = first?.type === "element" && first.tagName === "strong" && first.children[0]?.type === "text" ? first.children[0].value : "";
    if (!/^AC\d+$/.test(label)) return <li {...props}>{children}</li>;
    const [, ...rest] = Children.toArray(children);
    if (typeof rest[0] === "string") rest[0] = rest[0].replace(/^\s*:\s*/, "");
    return (
      <li {...props} className={styles.criterion}>
        <strong className={styles.criterionId}>{label}</strong>
        <div>{rest}</div>
      </li>
    );
  },
  // Wide tables scroll on their own instead of widening the page.
  table: ({ node: _node, ...props }) => (
    <div className={styles.proseTable}>
      <table {...props} />
    </div>
  ),
};

export function Markdown({ children }: { children: string }) {
  return (
    <div className={styles.prose}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
        {children}
      </ReactMarkdown>
    </div>
  );
}

/** Inline markdown from a doc table cell: backticks and bold only. */
export function InlineMd({ children }: { children: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{ p: ({ children }) => <>{children}</> }}
    >
      {children}
    </ReactMarkdown>
  );
}

export function TaskLink({ c }: { c: Pick<Candidate, "short" | "title"> }) {
  return (
    <IntentLink href={`/dashboard/tasks/${c.short}`} className={styles.link}>
      {c.short}
    </IntentLink>
  );
}

export const formatSeconds = (s: number) => {
  const m = Math.floor(s / 60);
  return m ? `${m} min ${Math.round(s % 60)} s` : `${Math.round(s)} s`;
};

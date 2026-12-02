import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Badge } from "@/components/arc/badge/badge";
import type { Candidate, GateKey } from "../_lib/tessera";
import { GATE_LABEL } from "../_lib/tessera";
import styles from "../dashboard.module.css";

export function PageHeader({
  title,
  lede,
  meta,
  before,
}: {
  title: string;
  lede?: React.ReactNode;
  meta?: React.ReactNode;
  before?: React.ReactNode;
}) {
  return (
    <header className={styles.header}>
      {before}
      <h1 className={styles.title}>{title}</h1>
      {lede ? <p className={styles.lede}>{lede}</p> : null}
      {meta ? <p className={styles.meta}>{meta}</p> : null}
    </header>
  );
}

export function Section({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <section className={styles.card} aria-label={title}>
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

export function Markdown({ children }: { children: string }) {
  return (
    <div className={styles.prose}>
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{children}</ReactMarkdown>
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
    <Link href={`/dashboard/tasks/${c.short}`} className={styles.link}>
      {c.short}
    </Link>
  );
}

export const formatSeconds = (s: number) => {
  const m = Math.floor(s / 60);
  return m ? `${m} min ${Math.round(s % 60)} s` : `${Math.round(s)} s`;
};

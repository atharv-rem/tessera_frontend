import { CircleCheckIcon, CircleXIcon, ClipboardListIcon } from "lucide-react";
import styles from "../dashboard.module.css";

/** A task's outcome as a tinted pill: icon and word, so it never relies on colour alone. */
export function StatusPill({ status, label }: { status: "accepted" | "rejected"; /** Replaces the outcome word, e.g. with the gate that stopped the task. */ label?: string }) {
  const Icon = status === "accepted" ? CircleCheckIcon : CircleXIcon;
  return (
    <span className={styles.statusPill} data-status={status}>
      <Icon size={14} strokeWidth={2.25} aria-hidden="true" />
      {label ?? (status === "accepted" ? "Accepted" : "Rejected")}
    </span>
  );
}

/** A task's ID as a neutral grey pill. */
export function TaskPill({ id }: { id: string }) {
  return (
    <span className={styles.statusPill} data-status="task">
      <ClipboardListIcon size={14} strokeWidth={2.25} aria-hidden="true" />
      {id}
    </span>
  );
}

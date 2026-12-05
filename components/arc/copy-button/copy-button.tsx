"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { motionTokens } from "../lib/motion-tokens";
import { useCopyFeedback } from "../lib/use-copy-feedback";
import { CopyGlyph } from "./copy-glyph";
import styles from "./copy-button.module.css";

export interface CopyButtonProps {
  value: string;
  label?: string;
  className?: string;
  iconOnly?: boolean;
  variant?: "outline" | "plain";
  disabled?: boolean;
  onCopied?: () => void;
}

const ease = [...motionTokens.ease.standard] as [number, number, number, number];
const instant = { duration: 0 } as const;
/* The glyph is plain CSS (copy-glyph.tsx), so pages can use it without the animation library. */
export { CopyGlyph };

export function CopyButton({ value, label = "Copy", className, iconOnly = false, variant = "outline", disabled, onCopied }: CopyButtonProps) {
  const { state, copy } = useCopyFeedback(1800);
  const reduced = useReducedMotion() ?? false;
  const [pulse, setPulse] = useState(0);
  const text = state === "copied" ? "Copied" : state === "error" ? "Failed" : label;
  async function handleCopy() {
    if (await copy(value)) {
      setPulse(count => count + 1);
      onCopied?.();
    }
  }

  const words = reduced
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0, transition: instant }, transition: instant }
    : {
      initial: { opacity: 0, y: 3 },
      animate: { opacity: 1, y: 0 },
      exit: { opacity: 0, y: -3, transition: { duration: motionTokens.duration.instant, ease } },
      transition: { duration: motionTokens.duration.standard, ease, delay: .04 },
    };

  return <><motion.button
    type="button"
    className={[styles.button, iconOnly && styles.iconOnly, variant === "plain" && styles.plain, className].filter(Boolean).join(" ")}
    onClick={() => void handleCopy()}
    aria-label={label}
    data-copy-state={state}
    disabled={disabled}
    whileTap={disabled || reduced ? undefined : { scale: .97 }}
    transition={motionTokens.spring.snappy}
  >
    <CopyGlyph state={state} pulse={pulse} reduced={reduced} />
    {/* The label keeps the width of its longest word, so the button never resizes and nothing around it moves. */}
    {!iconOnly && <span className={styles.label} aria-hidden="true">
      {[label, "Copied", "Failed"].map(word => <span key={word} className={styles.sizer}>{word}</span>)}
      <AnimatePresence initial={false}>
        <motion.span key={text} className={styles.word} {...words}>{text}</motion.span>
      </AnimatePresence>
    </span>}
  </motion.button><span className={styles.srOnly} role="status" aria-live="polite">{state === "idle" ? "" : state === "error" ? `${label}: Could not copy` : `${label}: Copied`}</span></>;
}

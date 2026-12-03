"use client";

import Link from "next/link";
import { useId, useState, type ReactNode } from "react";
import { ChevronDown } from "runeicons-react/icons/ChevronDown";
import { CircleCheck } from "runeicons-react/icons/CircleCheck";
import { CircleX } from "runeicons-react/icons/CircleX";
import { Sparkles } from "runeicons-react/icons/Sparkles";
import type { Stop } from "./run-results";
import { stepNumber, type Step } from "./steps";

/** Wraps a Rune icon, which only takes `size`, so it can be sized by CSS. */
export function Glyph({ children, size = 16 }: { children: ReactNode; size?: number }) {
  return (
    <span
      aria-hidden
      className="flex shrink-0 items-center justify-center [&>svg]:size-full"
      style={{ width: size, height: size }}
    >
      {children}
    </span>
  );
}

/** "PHASE 01" tag that sits before each phase name. */
export function PhaseTag({ index }: { index: number }) {
  return (
    <span className="inline-flex h-7 shrink-0 items-center gap-[7px] rounded-lg border border-neutral-200 bg-white p-[3px] pl-2.5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
      <span className="text-[10.5px] leading-none font-semibold tracking-[0.08em] text-neutral-500 uppercase">
        Phase
      </span>
      <span className="flex h-full min-w-[21px] items-center justify-center rounded-[5px] bg-neutral-900 px-1 text-[11px] leading-none font-semibold text-white tabular-nums">
        {String(index + 1).padStart(2, "0")}
      </span>
    </span>
  );
}

/** A grey inset row, label on the left and value on the right. */
function Row({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 rounded-xl bg-neutral-100 p-3 text-[13px] leading-snug">
      <span className="shrink-0 text-neutral-500">{label}</span>
      <span className="min-w-0 truncate text-right text-neutral-900 [&_code]:bg-transparent [&_code]:p-0">{children}</span>
    </div>
  );
}

/**
 * Opening state for a card: it peeks open while hovered or keyboard-focused,
 * and a click or Enter pins it open until clicked again.
 */
function useDisclosure() {
  const [pinned, setPinned] = useState(false);
  const [peek, setPeek] = useState(false);
  return {
    open: pinned || peek,
    pinned,
    toggle: () => {
      if (pinned) setPeek(false);
      setPinned(!pinned);
    },
    hover: {
      onMouseEnter: () => setPeek(true),
      onMouseLeave: () => setPeek(false),
      onFocus: (e: React.FocusEvent<HTMLElement>) => {
        if (e.target.matches(":focus-visible")) setPeek(true);
      },
      onBlur: (e: React.FocusEvent<HTMLElement>) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setPeek(false);
      },
    },
  };
}

const cardShell =
  "flex flex-col gap-3 rounded-[18px] bg-white p-3 ring-1 ring-black/10 transition-shadow shadow-[0_1px_2px_rgba(0,0,0,0.05),0_8px_24px_-12px_rgba(0,0,0,0.18)]";

export function StepCard({
  step,
  stops = [],
  className = "",
}: {
  step: Step;
  stops?: Stop[];
  className?: string;
}) {
  const { open, pinned, toggle, hover } = useDisclosure();
  const detailId = useId();
  const number = String(stepNumber(step.id)).padStart(2, "0");

  return (
    <article
      {...hover}
      className={`${cardShell} ${open ? "shadow-[0_1px_2px_rgba(0,0,0,0.05),0_18px_40px_-16px_rgba(0,0,0,0.3)]" : ""} ${className}`}
    >
      <h3>
        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          aria-controls={detailId}
          className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl text-left text-neutral-900 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-black"
        >
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-neutral-100">
            <Glyph>
              <step.Icon />
            </Glyph>
          </span>
          {/* Gate code: a tile the same size as the icon tile beside it. */}
          {step.code && (
            <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-neutral-900 font-mono text-[12px] leading-none font-semibold text-white">
              {step.code}
            </span>
          )}
          <span className="min-w-0 flex-1 text-[15px] leading-tight font-semibold tracking-[-0.01em]">
            {step.title}
          </span>
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-neutral-100 font-mono text-[11px] leading-none text-neutral-500">
            {number}
          </span>
        </button>
      </h3>

      <div className="flex flex-col gap-3">
        <div className="rounded-xl bg-neutral-100 p-3 text-[13px] leading-snug">
          <p className="text-neutral-500">Question</p>
          <p className="mt-0.5 text-neutral-900">{step.question}</p>
        </div>

        {step.fact && <Row label={step.fact.label}>{step.fact.value}</Row>}

        {step.model && (
          <Row
            label={
              <span className="flex items-center gap-1.5">
                <Glyph size={14}>
                  <Sparkles />
                </Glyph>
                Model
              </span>
            }
          >
            <span className="font-mono text-[12px]">{step.model}</span>
          </Row>
        )}

        {/* Rejected tasks: a darker grey than the other rows, so they stand out without colour. */}
        {stops.length > 0 && (
          <div className="rounded-xl bg-[#e4e4e4] p-3 dark:bg-neutral-200 text-[13px] leading-snug text-neutral-900">
            <p className="flex items-center gap-1.5 font-medium">
              <Glyph size={14}>
                <CircleX />
              </Glyph>
              Rejected here in Batch 3
            </p>
            <ul className="mt-1 flex flex-col gap-1">
              {stops.map((stop) => (
                <li key={stop.task} className="text-neutral-600">
                  <Link
                    href={stop.href}
                    className="rounded font-mono text-[12px] font-medium text-neutral-900 underline decoration-neutral-400 underline-offset-2 hover:decoration-neutral-900 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-black"
                    aria-label={`${stop.task}: see why it was rejected`}
                  >
                    {stop.task}
                  </Link>
                  {open && <span className="block text-[12.5px]">{stop.note}</span>}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* "What we check" grows open from 0fr to 1fr. */}
        <div
          id={detailId}
          role="region"
          aria-label={`What we check: ${step.title}`}
          className={`-mt-3 grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
        >
          <div className="overflow-hidden">
            {/* Its own top space, so a closed panel adds no gap. */}
            <div className="pt-3">
            <div
              className={`rounded-xl border border-neutral-200 bg-neutral-50 p-3 text-[13px] leading-relaxed text-neutral-700 transition-[visibility] duration-200 ${open ? "visible" : "invisible"}`}
            >
              <p className="mb-1 text-[11px] font-semibold tracking-[0.03em] text-neutral-900 uppercase">
                What we check
              </p>
              {step.detail}
            </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={toggle}
          tabIndex={-1}
          aria-hidden
          className="flex cursor-pointer items-center justify-center gap-1 rounded-lg text-[11.5px] leading-4 text-neutral-400 transition-colors hover:text-neutral-800"
        >
          {pinned ? "Close" : open ? "Click to keep open" : "What we check"}
          <span className={`transition-transform ${open ? "rotate-180" : ""}`}>
            <Glyph size={12}>
              <ChevronDown />
            </Glyph>
          </span>
        </button>
      </div>
    </article>
  );
}

/**
 * The two end states after the last check: filled for accepted, outlined for
 * rejected. `stacked` puts the count under the title, for half-width cards.
 */
export function EndCard({
  kind,
  title,
  detail,
  count,
  stacked = false,
  className = "",
}: {
  kind: "accepted" | "rejected";
  title: string;
  detail: string;
  count: number;
  stacked?: boolean;
  className?: string;
}) {
  const accepted = kind === "accepted";
  const href = accepted ? "/dashboard/accepted" : "/dashboard/rejected";
  const pill = (
    <span
      className={`w-fit rounded-full px-2 py-0.5 text-[11.5px] font-medium whitespace-nowrap ${accepted ? "bg-neutral-900 text-white" : "border border-neutral-300 text-neutral-700"}`}
    >
      {count} in Batch 3
    </span>
  );
  return (
    <article className={`${cardShell} relative transition-shadow hover:shadow-[0_1px_2px_rgba(0,0,0,0.05),0_18px_40px_-16px_rgba(0,0,0,0.3)] ${className}`}>
      <div className="flex items-center gap-2.5">
        <span
          className={`flex size-7 shrink-0 items-center justify-center rounded-lg ${accepted ? "bg-neutral-900 text-white" : "border border-dashed border-neutral-900 text-neutral-900"}`}
        >
          <Glyph>{accepted ? <CircleCheck /> : <CircleX />}</Glyph>
        </span>
        <h3 className="flex-1 text-[15px] font-semibold tracking-[-0.01em] text-neutral-900">
          {/* The whole card is clickable through this link's ::after. */}
          <Link
            href={href}
            className="rounded after:absolute after:inset-0 after:rounded-[18px] after:content-[''] hover:underline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-black"
          >
            {title}
          </Link>
        </h3>
        {!stacked && pill}
      </div>
      {stacked && pill}
      <p className="flex-1 rounded-xl bg-neutral-100 p-3 text-[13px] leading-snug text-neutral-700">
        {detail}
      </p>
    </article>
  );
}

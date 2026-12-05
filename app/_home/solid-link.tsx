import Link from "next/link";
import type { ReactNode } from "react";

/**
 * A section's one onward link: a compact button, white with a hairline border in
 * light mode and black with a light outline in dark mode, each with a soft lift
 * shadow. The arrow sits in its own disc and nudges forward on hover. Colours are
 * literal: the theme flips the neutral scale in dark mode.
 */
export function SolidLink({ href, className = "", children }: { href: string; className?: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className={`group inline-flex h-10 items-center gap-3 rounded-[10px] border py-1 pr-1 pl-4.5 text-[14px] font-medium tracking-[-0.005em] transition-[background-color,border-color,box-shadow] duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 active:scale-[0.98] motion-reduce:active:scale-100 border-[#e4e4e7] bg-[#ffffff] text-[#18181b] shadow-[0_1px_2px_rgb(0_0_0/0.06),0_6px_16px_-8px_rgb(0_0_0/0.18)] hover:border-[#d4d4d8] hover:bg-[#fafafa] hover:shadow-[0_1px_2px_rgb(0_0_0/0.08),0_10px_22px_-10px_rgb(0_0_0/0.25)] dark:border-[#ffffff26] dark:bg-[#000000] dark:text-[#ffffff] dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.08),0_1px_2px_rgb(0_0_0/0.5),0_8px_20px_-8px_rgb(0_0_0/0.8)] dark:hover:border-[#ffffff40] dark:hover:bg-[#141414] ${className}`}
    >
      {children}
      <span
        aria-hidden
        className="grid size-8 place-items-center rounded-[7px] bg-[#f4f4f5] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5 motion-reduce:transition-none dark:bg-[#ffffff1f]"
      >
        <svg viewBox="0 0 16 16" className="size-3.5 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:1.75]">
          <path d="M3.5 8h9 M8.5 4l4 4-4 4" />
        </svg>
      </span>
    </Link>
  );
}

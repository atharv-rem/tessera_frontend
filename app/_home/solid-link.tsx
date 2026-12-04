import Link from "next/link";
import type { ReactNode } from "react";

/** A section's one onward link: a solid button, dark on light and light on dark. */
export function SolidLink({ href, className = "", children }: { href: string; className?: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className={`inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-neutral-900 px-5 text-[15px] font-medium text-white transition-colors hover:bg-neutral-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 ${className}`}
    >
      {children}
      <span aria-hidden> →</span>
    </Link>
  );
}

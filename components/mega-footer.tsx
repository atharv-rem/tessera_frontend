"use client";

import { ArrowRightIcon, CheckIcon } from "lucide-react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import Link from "next/link";
import { type ComponentProps, type FormEvent, type ReactNode, useId, useState } from "react";
import { cn } from "@/lib/utils";

export interface FooterLink {
  label: string;
  href: string;
  badge?: string;
}

export interface FooterColumn {
  title: string;
  links: FooterLink[];
}

export interface MegaFooterProps {
  brand: { name: string; mark?: ReactNode; tagline?: string; href?: string };
  columns: FooterColumn[];
  socials?: { label: string; href: string; icon: ReactNode }[];
  newsletter?: { title: string; placeholder?: string; onSubscribe?: (email: string) => void };
  className?: string;
}

const linkClass =
  "relative rounded-sm text-muted-foreground after:absolute after:-inset-x-1 after:-inset-y-1.5 after:content-['']  text-sm outline-none transition-colors duration-150 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring";

/** Pages go through next/link; files (.pdf, .json, .txt) are plain links; other sites open in a new tab. */
function FooterAnchor({ href, children, ...props }: ComponentProps<"a"> & { href: string }) {
  if (/^https?:/.test(href)) {
    return (
      <a {...props} href={href} rel="noopener noreferrer" target="_blank">
        {children}
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    );
  }
  if (href.startsWith("/") && !/\.\w+$/.test(href)) {
    return (
      <Link {...props} href={href}>
        {children}
      </Link>
    );
  }
  return (
    <a {...props} href={href}>
      {children}
    </a>
  );
}

function FooterNewsletter({ title, placeholder, onSubscribe }: NonNullable<MegaFooterProps["newsletter"]>) {
  const fieldId = useId();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "error" | "done">("idle");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) return setState("error");
    onSubscribe?.(email.trim());
    setState("done");
  };
  return (
    <form className="mt-8 max-w-xs" noValidate onSubmit={submit}>
      <label className="font-medium text-sm" htmlFor={fieldId}>
        {title}
      </label>
      <div
        className={cn(
          "mt-2.5 flex h-10 items-center rounded-lg border bg-background p-1 shadow-xs/5 transition-[border-color,box-shadow] duration-150 has-focus-visible:border-ring has-focus-visible:ring-[3px] has-focus-visible:ring-ring/24 sm:h-9 dark:bg-input/32",
          state === "error" && "border-destructive/40",
        )}
      >
        <input
          aria-describedby={`${fieldId}-msg`}
          aria-invalid={state === "error"}
          autoComplete="email"
          className="h-full min-w-0 flex-1 bg-transparent px-2 text-base outline-none placeholder:text-muted-foreground/70 sm:text-sm"
          disabled={state === "done"}
          id={fieldId}
          onChange={(e) => {
            setEmail(e.target.value);
            if (state === "error") setState("idle");
          }}
          placeholder={placeholder ?? "you@company.com"}
          type="email"
          value={email}
        />
        <button
          aria-label="Subscribe"
          className={cn(
            "flex aspect-square h-full shrink-0 cursor-pointer items-center justify-center rounded-sm outline-none transition-[background-color,translate,scale,rotate] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.94]",
            state === "done" ? "bg-emerald-600 text-white" : "bg-primary text-primary-foreground hover:bg-primary/90",
          )}
          disabled={state === "done"}
          type="submit"
        >
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.6 }}
              initial={{ opacity: 0, scale: 0.6 }}
              key={state === "done" ? "done" : "go"}
              transition={{ duration: 0.18 }}
            >
              {state === "done" ? <CheckIcon className="size-3.5" strokeWidth={3} /> : <ArrowRightIcon className="size-3.5" />}
            </motion.span>
          </AnimatePresence>
        </button>
      </div>
      <p
        className={cn("mt-1.5 min-h-4 text-xs", state === "error" ? "text-destructive" : "text-muted-foreground")}
        id={`${fieldId}-msg`}
        role={state === "error" ? "alert" : undefined}
      >
        {state === "error"
          ? "Check the address and try again."
          : state === "done"
            ? "Thanks. The next digest lands on the 1st."
            : "One email a month. No tracking pixels."}
      </p>
    </form>
  );
}

export function MegaFooter({
  brand,
  columns,
  socials = [],
  newsletter,
  className,
}: MegaFooterProps) {
  return (
    <MotionConfig reducedMotion="user">
      <footer className={cn("relative mx-auto w-full max-w-[1100px] overflow-hidden", className)}>
        <div className="grid gap-12 border-t pt-12 sm:pt-16 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,2fr)] lg:gap-16">
          <div>
            <FooterAnchor className="inline-flex items-center gap-2 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring" href={brand.href ?? "#"}>
              {brand.mark}
              <span className="font-heading font-semibold text-base tracking-tight">{brand.name}</span>
            </FooterAnchor>
            {brand.tagline && (
              <p className="mt-3 max-w-xs text-pretty text-muted-foreground text-sm leading-relaxed">{brand.tagline}</p>
            )}
            {newsletter && <FooterNewsletter {...newsletter} />}
            {socials.length > 0 && (
              <ul className="mt-6 flex gap-1">
                {socials.map((social) => (
                  <li key={social.label}>
                    <FooterAnchor
                      aria-label={social.label}
                      className="flex size-9 items-center justify-center rounded-lg text-muted-foreground outline-none transition-[background-color,color,translate,scale,rotate] duration-150 ease-out hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.94] [&_svg]:size-4"
                      href={social.href}
                    >
                      {social.icon}
                    </FooterAnchor>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-4">
            {columns.map((column) => (
              <div key={column.title}>
                <h3 className="font-medium text-sm">{column.title}</h3>
                <ul className="mt-4 space-y-3">
                  {column.links.map((link) => (
                    <li className="flex items-center gap-2" key={link.label}>
                      <FooterAnchor className={linkClass} href={link.href}>
                        {link.label}
                      </FooterAnchor>
                      {link.badge && (
                        <span className="rounded-full bg-muted px-1.5 py-px font-medium text-[0.625rem] text-muted-foreground tabular-nums">
                          {link.badge}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div aria-hidden className="pointer-events-none mt-10 select-none overflow-hidden sm:mt-14">
          <motion.p
            className="bg-linear-to-b from-foreground/14 via-foreground/6 to-foreground/0 bg-clip-text text-center font-heading font-semibold text-[clamp(4rem,24vw,26rem)] text-transparent leading-[0.8] tracking-[-0.06em]"
            initial={{ opacity: 0, y: "16%" }}
            transition={{ duration: 0.9, ease: [0.23, 1, 0.32, 1] }}
            viewport={{ once: true, amount: 0.4 }}
            whileInView={{ opacity: 1, y: "0%" }}
          >
            {brand.name.toLowerCase()}
          </motion.p>
        </div>
      </footer>
    </MotionConfig>
  );
}

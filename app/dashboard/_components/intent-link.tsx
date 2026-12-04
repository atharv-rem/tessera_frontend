"use client";

import Link from "next/link";
import { useState, type ComponentProps } from "react";

/**
 * A link to a task page. In view it only prefetches the route's shared shell; the
 * task itself is fetched once the pointer, keyboard focus or a finger lands on the
 * link, so a list of tasks doesn't download every one of them.
 */
export function IntentLink({ onMouseEnter, onFocus, onTouchStart, ...props }: Omit<ComponentProps<typeof Link>, "prefetch">) {
  const [intent, setIntent] = useState(false);
  return (
    <Link
      {...props}
      prefetch={intent ? true : "auto"}
      onMouseEnter={(e) => {
        setIntent(true);
        onMouseEnter?.(e);
      }}
      onFocus={(e) => {
        setIntent(true);
        onFocus?.(e);
      }}
      onTouchStart={(e) => {
        setIntent(true);
        onTouchStart?.(e);
      }}
    />
  );
}

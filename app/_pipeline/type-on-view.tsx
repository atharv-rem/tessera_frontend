"use client";

import { useEffect, useRef, useState } from "react";
import TypedText from "../typed-text";

/**
 * The hero's typing animation, held back until the text scrolls into view.
 * Until then the characters stay hidden (see .typing-wait in globals.css);
 * removing the class starts their CSS animations.
 */
export default function TypeOnView({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setSeen(true);
          observer.disconnect();
        }
      },
      { threshold: 0.6 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <span ref={ref} className={seen ? "" : "typing-wait"}>
      <TypedText lines={[text]} startMs={150} />
    </span>
  );
}

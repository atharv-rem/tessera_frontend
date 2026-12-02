import type { CSSProperties } from "react";

const START_MS = 400;
const STEP_MS = 65;

/**
 * Types out lines of text one character at a time, using CSS only.
 * Every character is laid out from the start and merely hidden, so nothing
 * shifts while typing.
 */
export default function TypedText({
  lines,
  startMs = START_MS,
}: {
  lines: string[];
  /** Delay before the first character, from when the animation starts. */
  startMs?: number;
}) {
  return (
    <>
      <span className="sr-only">{lines.join(" ")}</span>
      <span aria-hidden="true">
        {lines.map((line, lineIndex) => {
          const offset = lines.slice(0, lineIndex).join("").length;

          return (
            <span key={line} className="block">
              {Array.from(line, (char, charIndex) => (
                <span
                  key={charIndex}
                  className="type-char"
                  style={
                    {
                      "--delay": `${startMs + (offset + charIndex) * STEP_MS}ms`,
                    } as CSSProperties
                  }
                >
                  {char}
                </span>
              ))}
            </span>
          );
        })}
      </span>
    </>
  );
}

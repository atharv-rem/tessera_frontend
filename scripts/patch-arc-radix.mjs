// Arc's free accordion, tabs and card pass a `render={<motion.x />}` prop to
// Radix parts, but no released Radix version accepts `render`. This rewrites
//   <Part … render={<El props />}>children</Part>
// into Radix's equivalent
//   <Part … asChild><El props>children</El></Part>
// Re-run after reinstalling those Arc components:  node scripts/patch-arc-radix.mjs
import { readFileSync, writeFileSync } from "node:fs";

const FILES = [
  "components/arc/accordion/accordion.tsx",
  "components/arc/tabs/tabs.tsx",
  "components/arc/card/card.tsx",
];

/** Index just past the `/>` that closes a self-closing JSX element starting at `start`. */
function endOfElement(src, start) {
  let depth = 0;
  for (let i = start; i < src.length; i++) {
    const ch = src[i];
    if (ch === "{") depth++;
    else if (ch === "}") depth--;
    else if (depth === 0 && ch === "/" && src[i + 1] === ">") return i + 2;
  }
  throw new Error("Unclosed element");
}

function patch(src) {
  let count = 0;
  for (;;) {
    const at = src.indexOf(" render={<");
    if (at < 0) return { src, count };
    const elStart = at + " render={".length;
    const elEnd = endOfElement(src, elStart);
    if (src[elEnd] !== "}" || src[elEnd + 1] !== ">") throw new Error(`Unexpected text after render prop at ${at}`);
    const element = src.slice(elStart, elEnd); // <motion.div … />
    const tag = /^<([\w.]+)/.exec(element)[1];
    const open = src.lastIndexOf("<", at);
    const part = /^<([\w.]+)/.exec(src.slice(open))[1];
    const close = src.indexOf(`</${part}>`, elEnd);
    if (close < 0) throw new Error(`No closing </${part}>`);
    const children = src.slice(elEnd + 2, close);
    const wrapped = `${element.slice(0, -2).trimEnd()}>${children}</${tag}>`;
    src = `${src.slice(0, at)} asChild>${wrapped}${src.slice(close)}`;
    count++;
  }
}

for (const file of FILES) {
  const before = readFileSync(file, "utf8");
  const { src, count } = patch(before);
  if (count) writeFileSync(file, src);
  console.log(`${file}: ${count} render prop${count === 1 ? "" : "s"} rewritten`);
}

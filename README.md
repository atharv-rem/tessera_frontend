This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Dashboard data

The dashboard at `/dashboard` reads everything at build time from `data/tessera/`, a copy of the evidence in the [Tessera repo](https://github.com/AthulRm18/Tessera). To refresh it, run `node scripts/sync-evidence.mjs` against a checkout of that repo, then rebuild. The stated numbers on the Claims audit page come from `data/claims.json` and are checked against the files on every build. Every headline number on the homepage has an entry there too.

What the site builds from that data:

- **Homepage** (`app/page.tsx`, `app/_home/`): proof numbers, the self-repair examples quoted from `run.log`, the rejected tasks, a look inside one task, and a claims band. `app/_home/home-data.ts` computes all of it.
- **Run log** (`/dashboard/log`), **Run timeline** (`/dashboard/timeline`) and **Planted bugs** (`/dashboard/mutations`). `app/dashboard/_lib/run-log.ts` parses `evidence/runs/batch3/run.log` (the 80-column wrapped lines are rejoined).
- **Task packages**: `scripts/build-packages.mjs` runs before `dev` and `build` and zips each accepted task from `data/tessera/samples/` into `public/packages/<task_id>.zip` (git-ignored). It needs no dependency.
- **Run report** (`/dashboard/report.pdf` and `/dashboard/report.json`): the run summary, one entry per candidate and the claims audit, prerendered at build time. Both read `app/dashboard/_lib/report.ts`; the PDF is laid out with `@react-pdf/renderer` in the dashboard's fonts (from the `@fontsource` packages) and chart style.
- **Link previews**: `app/opengraph-image.tsx` draws the preview image from the same numbers.
- **Keyboard**: ⌘K / Ctrl+K or `/` opens search across pages, tasks and task files. `j` / `k` move between tasks and `?` lists the shortcuts.

## Reused components

| Component | Licence | Where | Notes |
| --- | --- | --- | --- |
| [Arc](https://uiarc.dev) | MIT | `components/arc/` | Installed from the `@uiarc` shadcn registry. The homepage uses its animated counter (proof numbers) and copy button (reproduce command) inside a `.arc` wrapper. The dashboard dark mode uses Arc's own `data-theme="dark"` tokens. `scripts/scope-arc-foundation.mjs` scopes Arc's tokens to `.arc` so they don't change the landing page. `scripts/patch-arc-radix.mjs` changes Accordion, Tabs and Card to use Radix `asChild`. Local changes: `sortable-data-table` columns accept an `icon` shown in the header, and `timeline` events accept `dateOnly` (with an optional `timeText` in place of the clock time) and the timeline a `countNoun` for its day counts. |
| [Dither Kit](https://www.tripwire.sh/dither-kit) | **None found** (no LICENSE in [the repo](https://github.com/Boring-Software-Inc/dither-kit); check with the author before shipping) | `components/dither-kit/` | The Overview funnel and outcome donut, the Checks rejection chart, the Variety distinctness matrix and the Planted bugs squares (its dither painter; the kit has no grid chart), through `app/dashboard/_components/dither-charts.tsx`. Installed from `https://tripwire.sh/r/{name}.json`. Colours come from its own fixed palette, not the theme tokens. One local change: `palette.ts` adds a `lightblue` colour for the donut's second slice. The donut's centre total is our overlay; Dither Kit has no centre label. |
| [Bklit UI](https://bklit.com) | MIT | `components/charts/` | The other charts: the Run timeline bars (stacked series, one per colour), through `app/dashboard/_components/charts.tsx`. Installed from the `@bklit` shadcn registry. One local change: `bar-y-axis.tsx` lets row labels use the chart's left margin instead of a fixed 70px. |
| [`@pierre/diffs`](https://diffs.com) | Apache-2.0 | `app/dashboard/_components/task-parts.tsx` | Reference patch (split and unified) and test file viewers on task pages, in light or dark. |
| [devl.dev Log Stream](https://devl.dev/r/log-stream.json) | MIT | `components/log-stream.tsx` | The Run log page. Adapted to a finished log: streaming, pause and follow removed; line number and task replace timestamp and service; levels come from the line itself; `?filter=` and `#L` links added. |
| [devl.dev Terminal](https://devl.dev/r/terminal.json) | Not checked | `components/terminal.tsx` | The one-command check on the Reproduce page. Adapted to a static script: typing, spinners, timer, skip and replay removed; Replay replaced by Copy; shell syntax colours added. |
| [devl.dev Mega Footer](https://devl.dev/r/mega-footer.json) | Not checked | `components/mega-footer.tsx` | The homepage footer, filled by `app/_home/site-footer.tsx`. The bottom bar (status pill, legal row, language and theme switches) is removed and the newsletter is not used. Links go through `next/link`; badge and message colours use tokens this theme has; the wordmark is sized for the full-width page. |
| [LobeHub Icons](https://github.com/lobehub/lobe-icons) | MIT | `components/openai-icon.tsx` | The OpenAI mark beside model names on the Cost page. The logo is a trademark of OpenAI. |
| [Radix Dialog](https://www.radix-ui.com/primitives/docs/components/dialog) | MIT | `app/dashboard/_components/command-palette.tsx` | The search palette and the keyboard shortcuts dialog. Already a dependency. |
| [shadcn/ui](https://ui.shadcn.com) | MIT | `components/ui/` | Sidebar and its primitives. |
| [react-markdown](https://github.com/remarkjs/react-markdown) + [remark-gfm](https://github.com/remarkjs/remark-gfm) | MIT | `app/dashboard/_components/page-parts.tsx` | Renders instruction.md and the check docs. |

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

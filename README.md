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

The dashboard at `/dashboard` reads everything at build time from `data/tessera/`, a copy of the evidence in the [Tessera repo](https://github.com/AthulRm18/Tessera). To refresh it, run `node scripts/sync-evidence.mjs` against a checkout of that repo, then rebuild. The stated numbers on the Claims audit page come from `data/claims.json` and are checked against the files on every build.

## Reused components

| Component | Licence | Where | Notes |
| --- | --- | --- | --- |
| [Arc](https://uiarc.dev) | MIT | `components/arc/` | Installed from the `@uiarc` shadcn registry. `scripts/scope-arc-foundation.mjs` scopes Arc's tokens to `.arc` so they don't change the landing page. `scripts/patch-arc-radix.mjs` changes Accordion, Tabs and Card to use Radix `asChild`. |
| [Bklit UI](https://bklit.com) | MIT | `components/charts/` | Every chart: the Overview funnel and outcome donut, and the Gates rejection chart, through `app/dashboard/_components/charts.tsx`. Installed from the `@bklit` shadcn registry. One local change: `bar-y-axis.tsx` lets row labels use the chart's left margin instead of a fixed 70px. |
| [`@pierre/diffs`](https://diffs.com) | Apache-2.0 | `app/dashboard/_components/task-parts.tsx` | Reference patch (split and unified) and test file viewers on task pages. |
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

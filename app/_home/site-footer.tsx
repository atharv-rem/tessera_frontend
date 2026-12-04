/* The homepage footer. A server component: every badge is computed from the evidence. */
import Image from "next/image";
import { BrandLogo } from "runeicons-react/brands";
import { MegaFooter } from "@/components/mega-footer";
import { candidates } from "../dashboard/_lib/tessera";
import { claimsBand, closing } from "./home-data";

export function SiteFooter() {
  const { repo } = closing();
  const { total, matched } = claimsBand();
  const all = candidates();
  const count = (status: "accepted" | "rejected") => String(all.filter((c) => c.status === status).length);

  return (
    <MegaFooter
      className="max-w-none px-5 sm:px-10 lg:px-16"
      brand={{
        name: "Tessera",
        href: "/",
        mark: <Image src="/icon.svg" alt="" width={24} height={24} />,
        tagline: "Verified coding tasks for AI agents, written from a real repo and each one proven valid.",
      }}
      socials={[
        {
          label: "Tessera on GitHub",
          href: repo,
          icon: (
            // The logo ships near-black; invert it on the dark theme.
            <span className="flex size-4 dark:invert [&>svg]:size-full">
              <BrandLogo name="github" />
            </span>
          ),
        },
      ]}
      columns={[
        {
          title: "The run",
          links: [
            { label: "Overview", href: "/dashboard" },
            { label: "Candidates", href: "/dashboard/candidates", badge: String(all.length) },
            { label: "Accepted", href: "/dashboard/accepted", badge: count("accepted") },
            { label: "Rejected", href: "/dashboard/rejected", badge: count("rejected") },
          ],
        },
        {
          title: "Analysis",
          links: [
            { label: "Checks", href: "/dashboard/gates" },
            { label: "Variety", href: "/dashboard/variety" },
            { label: "Run timeline", href: "/dashboard/timeline" },
            { label: "Cost & models", href: "/dashboard/cost" },
          ],
        },
        {
          title: "Evidence",
          links: [
            { label: "Claims audit", href: "/dashboard/claims", badge: `${matched}/${total}` },
            { label: "Planted bugs", href: "/dashboard/mutations" },
            { label: "Run log", href: "/dashboard/log" },
            { label: "Reproduce", href: "/dashboard/reproduce" },
          ],
        },
        {
          title: "Downloads",
          links: [
            { label: "Run report", href: "/dashboard/report.pdf", badge: "PDF" },
            { label: "Run data", href: "/dashboard/report.json", badge: "JSON" },
            { label: "For AI agents", href: "/llms.txt", badge: "TXT" },
          ],
        },
      ]}
    />
  );
}

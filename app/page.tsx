import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { BrandLogo } from "runeicons-react/brands";
import { LayoutGrid } from "runeicons-react/icons/LayoutGrid";
import "@/components/arc/foundation.scoped.css";
import { SITE_URL } from "@/lib/dualmark";
import { pageMetadata, SITE_NAME, SITE_TITLE } from "@/lib/seo";
import { closing, proofNumbers } from "./_home/home-data";
import { ClaimsBand, Closing, HeroIntro, InsideOneTask, ProofNumbers, SelfRepair, ThrownAway } from "./_home/sections";
import HowItWorks from "./_pipeline/how-it-works";
import ScrollQuote from "./scroll-quote";
import TypedText from "./typed-text";

/* Sized in em, so the buttons scale with the logo and wordmark. */
const navButton =
  "flex h-[2.3em] items-center justify-center rounded-xl border border-white/30 bg-white/15 text-[#f6f6f6] backdrop-blur-md transition-colors hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

/** Link previews: the description quotes the run's own numbers. */
export function generateMetadata(): Metadata {
  const [accepted, mutants, , solved] = proofNumbers();
  const description = `Tessera writes coding tasks for AI agents from a real repo and proves each one valid. In one full run: ${accepted.value}${accepted.suffix} candidates accepted, ${mutants.value}${mutants.suffix} planted bugs caught, ${solved.value}${solved.suffix} solved blind on the first try. Every number is recomputed from the evidence.`;
  return pageMetadata("/", SITE_TITLE, description);
}

/** schema.org description of the project, for search engines. The repo and licence are read from the evidence. */
function structuredData() {
  const { repo, license } = closing();
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", name: SITE_NAME, url: SITE_URL },
      {
        "@type": "SoftwareSourceCode",
        name: SITE_NAME,
        description: "Verified coding tasks for AI agents.",
        url: SITE_URL,
        codeRepository: repo,
        ...(license ? { license: `https://spdx.org/licenses/${license}.html` } : {}),
      },
    ],
  };
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export default function Home() {
  return (
    <main className="diagonal-box-pattern w-full">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredData() }} />
      <section className="hero page-column relative h-svh w-full overflow-hidden text-white">
        <Image
          src="/hero.webp"
          alt=""
          fill
          unoptimized
          loading="eager"
          fetchPriority="high"
          className="hero-image object-cover select-none"
        />

        <header className="hero-header absolute inset-x-0 top-0 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <Link href="/" className="flex items-center gap-[0.28em] text-[#f6f6f6]">
            <Image
              src="/logo.svg"
              alt=""
              width={34}
              height={37}
              className="h-auto w-[0.69em]"
            />
            <span className="font-sans font-semibold leading-none tracking-[-0.01em]">
              tessera
            </span>
          </Link>

          <nav className="ml-auto flex items-center gap-[0.45em] text-[length:max(0.875rem,0.46em)] font-medium leading-none tracking-[-0.01em]">
            <Link
              href="/dashboard"
              className={`${navButton} gap-[0.45em] px-[0.8em]`}
            >
              <span className="flex size-[1.15em] [&>svg]:size-full">
                <LayoutGrid />
              </span>
              Dashboard
            </Link>
            <a
              href="https://github.com/AthulRm18/Tessera"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Tessera on GitHub (opens in a new tab)"
              className={`${navButton} w-[2.3em]`}
            >
              {/* The logo ships near-black; invert it to show on the glass button. */}
              <span className="flex size-[1.2em] invert [&>svg]:size-full">
                <BrandLogo name="github" />
              </span>
            </a>
          </nav>
        </header>

        <h1 className="hero-title absolute inset-x-0 text-center font-display">
          <TypedText lines={["Verified coding", "tasks for AI agents"]} />
        </h1>

        {/* On the sand below the computer. On phones it moves under the hero. */}
        <HeroIntro onImage className="hero-intro absolute inset-x-0 bottom-0 hidden sm:flex" />
      </section>

      <ProofNumbers />

      <ScrollQuote text="Hand-written benchmarks are slow to make and leak into training data. Tessera generates fresh tasks from real repos and proves every one valid." />

      <SelfRepair />
      <ThrownAway />
      <InsideOneTask />
      <ClaimsBand />

      <HowItWorks />

      <Closing />
    </main>
  );
}

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { LayoutGrid } from "runeicons-react/icons/LayoutGrid";
import "@/components/arc/foundation.scoped.css";
import { SITE_URL } from "@/lib/dualmark";
import { pageMetadata, SITE_NAME, SITE_TITLE } from "@/lib/seo";
import { closing, proofNumbers } from "./_home/home-data";
import { InsideOneTask, ProofNumbers, ThrownAway } from "./_home/sections";
import { ThemeToggle } from "./dashboard/_components/theme";
import { Mascot } from "./_home/mascot";
import { EvidenceBento } from "./_home/evidence-bento";
import { SiteFooter } from "./_home/site-footer";
import { RepoWindow } from "./_home/repo-window";
import { repoFileIcons } from "./_home/file-icon";
import { RunCommand } from "./_home/run-command";
import HowItWorks from "./_pipeline/how-it-works";
import ScrollQuote from "./scroll-quote";
import TypedText from "./typed-text";

/* Frosted glass over the sky. Sized in em, so the buttons scale with the logo and wordmark. */
const navButton =
  "nav-glass flex h-[2.3em] items-center justify-center rounded-xl text-white backdrop-blur-md transition duration-150 active:scale-[0.96] motion-reduce:transform-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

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

/* The sky is the page's largest paint, but as a CSS background the browser only
   finds it once the stylesheet has loaded. A preload in <head> starts it with the
   HTML. Light is the default theme (dark is opted into, see theme-script.ts), so
   the light sky is the one preloaded; the media queries match the portrait
   breakpoint in globals.css, so each screen fetches only the copy it shows. */
const PORTRAIT = "(max-aspect-ratio: 4/5)";

export default function Home() {
  return (
    <main className="home w-full">
      {/* Rendered as elements, not ReactDOM.preload(): with Cache Components a
          preload() call from a server component only reaches the RSC payload,
          not the prerendered <head>. React hoists these links into <head>. */}
      <link rel="preload" as="image" href="/hero-sky.webp" fetchPriority="high" media={`not all and ${PORTRAIT}`} />
      <link rel="preload" as="image" href="/hero-sky-portrait.webp" fetchPriority="high" media={PORTRAIT} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredData() }} />
      <section className="hero keep-palette relative isolate w-full bg-[#3d9ed6] text-white dark:bg-[#1c1c1c]">
        <div aria-hidden className="hero-clouds">
          {/* One sky per theme; the CSS picks, so only the one shown is downloaded. */}
          <div style={{ "--sky": "url(/hero-sky.webp)", "--sky-dark": "url(/hero-clouds.webp)" } as CSSProperties} />
        </div>
        <header className="hero-header absolute inset-x-0 top-0 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <Link href="/" className="hero-wordmark flex items-center gap-[0.28em] text-[#f6f6f6]">
            <Image
              src="/logo.svg"
              loading="eager"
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
            <Link href="/dashboard" className={`${navButton} gap-[0.45em] px-[0.85em] font-semibold`}>
              <span className="nav-glass-ink flex size-[1.1em] [&>svg]:size-full">
                <LayoutGrid />
              </span>
              <span className="nav-glass-ink">Dashboard</span>
            </Link>
            <a
              href="https://github.com/AthulRm18/Tessera"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Tessera on GitHub (opens in a new tab)"
              title="GitHub"
              className={`${navButton} w-[2.3em] [&>svg]:size-[1.1em]`}
            >
              {/* The GitHub mark. */}
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                <path d="M12 .3a12 12 0 0 0-3.8 23.38c.6.12.83-.26.83-.57L9 21.07c-3.34.72-4.04-1.61-4.04-1.61-.55-1.39-1.34-1.76-1.34-1.76-1.08-.74.09-.73.09-.73 1.2.09 1.83 1.24 1.83 1.24 1.07 1.83 2.81 1.3 3.5 1 .1-.78.42-1.31.76-1.61-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.14-.3-.54-1.52.1-3.18 0 0 1-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.28-1.55 3.29-1.23 3.29-1.23.64 1.66.24 2.88.12 3.18a4.65 4.65 0 0 1 1.23 3.22c0 4.61-2.8 5.63-5.48 5.92.42.36.81 1.1.81 2.22l-.01 3.29c0 .32.21.69.82.57A12 12 0 0 0 12 .3" />
              </svg>
            </a>
            <ThemeToggle className={`${navButton} w-[2.3em] cursor-pointer [&>svg]:size-[1.15em]`} />
          </nav>
        </header>

        <div className="hero-body flex flex-col items-center">
          <h1 className="hero-title text-center font-display">
            <TypedText lines={["Verified coding", "tasks for AI agents"]} />
          </h1>
          <RunCommand />
          <div className="hero-window">
            <Mascot className="hero-mascot" />
            <RepoWindow icons={repoFileIcons()} className="relative z-[1] size-full" />
          </div>
        </div>
        <div aria-hidden className="hero-fade" />
      </section>

      <ScrollQuote text="Hand-written benchmarks are slow to make and leak into training data. Tessera generates fresh tasks from real repos and proves every one valid." />

      <ProofNumbers />
      <EvidenceBento />

      <ThrownAway />
      <InsideOneTask />

      <HowItWorks />

      <SiteFooter />
    </main>
  );
}

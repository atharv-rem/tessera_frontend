/** Per-page search and link-preview metadata. */
import type { Metadata } from "next";

export const SITE_NAME = "Tessera";
export const SITE_TITLE = "Tessera — Verified coding tasks for AI agents";

/** The root app/opengraph-image.tsx. A page that sets openGraph replaces the inherited one, so it has to name the image again. */
const IMAGE = { url: "/opengraph-image", width: 1200, height: 630, alt: "Tessera: verified coding tasks for AI agents" };

export function pageMetadata(path: string, title: string, description: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, siteName: SITE_NAME, type: "website", images: [IMAGE] },
    twitter: { card: "summary_large_image", title, description, images: [IMAGE] },
  };
}

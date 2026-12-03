import type { Metadata, Viewport } from "next";
import { Cal_Sans, Figtree } from "next/font/google";
import "./globals.css";
import { SITE_URL } from "@/lib/dualmark";
import { SITE_NAME, SITE_TITLE } from "@/lib/seo";
import { THEME_SCRIPT } from "./dashboard/_components/theme-script";
import { cn } from "@/lib/utils";

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
});

const calSans = Cal_Sans({
  variable: "--font-cal-sans",
  weight: "400",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  // Absolute URLs for link previews (og:image, og:url).
  metadataBase: new URL(SITE_URL),
  title: SITE_TITLE,
  description: "Verified coding tasks for AI agents.",
  applicationName: SITE_NAME,
  openGraph: { siteName: SITE_NAME, type: "website", locale: "en_US" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#0a7fc0" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={cn("h-full", "antialiased", figtree.variable, calSans.variable, "font-sans")}
      // The dashboard's dark mode script adds a class and data-theme before hydration.
      suppressHydrationWarning
    >
      <head>
        {/* Dashboard dark mode, applied before first paint. The root layout renders only on a full load, so this never renders on the client. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}

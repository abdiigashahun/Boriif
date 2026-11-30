import type { Metadata } from "next";
import { Suspense } from "react";
import { Plus_Jakarta_Sans, Source_Serif_4, JetBrains_Mono } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import { SiteHeader } from "@/components/site-header";
import { BackToOriginBar } from "@/components/back-to-origin-bar";
import { SiteFooter } from "@/components/site-footer";
import { getDictionary } from "@/i18n";
import { getSiteUrl } from "@/lib/env";
import "./globals.css";

const jakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta-sans",
  display: "swap",
});

const sourceSerif = Source_Serif_4({
  subsets: ["latin"],
  variable: "--font-source-serif",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const dict = getDictionary("om");

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: `${dict.brand.name} — ${dict.brand.tagline}`,
    template: `%s | ${dict.brand.name}`,
  },
  description: dict.brand.description,
  openGraph: {
    type: "website",
    locale: "om_ET",
    siteName: dict.brand.name,
    title: `${dict.brand.name} — ${dict.brand.tagline}`,
    description: dict.brand.description,
    images: [{ url: "/og", width: 1200, height: 630, alt: dict.brand.name }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${dict.brand.name} — ${dict.brand.tagline}`,
    description: dict.brand.description,
    images: ["/og"],
  },
  alternates: {
    types: {
      "application/rss+xml": `${getSiteUrl()}/rss.xml`,
    },
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="om"
      suppressHydrationWarning
      className={`${jakartaSans.variable} ${sourceSerif.variable} ${jetbrainsMono.variable} h-full`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
          >
            {dict.nav.skipToContent}
          </a>
          <SiteHeader />
          <div id="main-content" tabIndex={-1} className="flex flex-1 flex-col outline-none">
            <Suspense fallback={null}>
              <BackToOriginBar />
            </Suspense>
            {children}
          </div>
          <SiteFooter />
        </ThemeProvider>
      </body>
    </html>
  );
}

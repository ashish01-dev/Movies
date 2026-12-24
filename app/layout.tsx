import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { connection } from "next/server";
import { headers } from "next/headers";
import { preconnect } from "react-dom";
import "./globals.css";

import { Providers } from "@/components/layout/providers";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { ScrollBlur } from "@/components/layout/scroll-blur";
import { Snowfall } from "@/components/ui/snowfall";
import { getFilms } from "@/lib/server/catalog";
import type { SearchItem } from "@/lib/types";

const satoshi = localFont({
  src: "./fonts/satoshi-medium.woff2",
  variable: "--font-satoshi",
  display: "swap",
  weight: "500",
});

const jakarta = localFont({
  src: "./fonts/plus-jakarta-sans-variable.ttf",
  variable: "--font-jakarta",
  display: "swap",
  weight: "200 800",
});

// Manrope — the UI face 7movies uses for its navbar/tabs; applied to all
// chrome (navbar, tabs, buttons, inputs, settings) for a matching look.
const manrope = localFont({
  src: "./fonts/manrope-variable.woff2",
  variable: "--font-manrope",
  display: "swap",
  weight: "200 800",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Amovies — Movies & Series in HD",
    template: "%s · Amovies",
  },
  description:
    "Amovies — a cinematic streaming experience. Blockbusters, prestige series and open cinema, with IMDb, Rotten Tomatoes, Metacritic and user scores on every title.",
  applicationName: "Amovies",
  openGraph: {
    type: "website",
    siteName: "Amovies",
    title: "Amovies — Movies & Series in HD",
    description:
      "A curated streaming room for independent and open cinema. Hand-picked films, presented properly.",
    images: [{ url: "/media/artwork/sintel-poster.jpg", width: 900, height: 1273, alt: "Amovies" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Amovies — Movies & Series in HD",
    description: "A curated streaming room for independent and open cinema.",
    images: ["/media/artwork/sintel-poster.jpg"],
  },
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  colorScheme: "dark",
};

function toSearchIndex(catalog: Awaited<ReturnType<typeof getFilms>>): SearchItem[] {
  return catalog.map((film) => ({
    slug: film.slug,
    title: film.title,
    year: film.year,
    rating: film.rating,
    runtime: film.runtime,
    genres: film.genres,
    poster: film.poster,
    director: film.director,
    cast: film.cast,
  }));
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  preconnect("https://image.tmdb.org");
  preconnect("https://embed.vidrift.net");
  preconnect("https://cinesrc.st");
  preconnect("https://player.anthra.to");
  preconnect("https://www.vidy.st");
  // The nonce-based CSP in proxy.ts needs request-time rendering so Next.js
  // can stamp the fresh nonce on its inline scripts (see Next CSP guide).
  await connection();
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  // One catalog read for both the client search index and the modal store.
  const catalog = await getFilms();
  const searchIndex = toSearchIndex(catalog);
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      data-theme="dark"
      className={`${satoshi.variable} ${jakarta.variable} ${manrope.variable} dark`}
      suppressHydrationWarning
    >
      <body className="min-h-screen bg-void font-sans text-bone antialiased">
        {/* Apply the saved Liquid Glass setting before hydration so the glass
            engine starts only when it is on (it is off by default). */}
        <script
          nonce={nonce}
          dangerouslySetInnerHTML={{
            __html:
              '(function(){try{var r=localStorage.getItem("nocturne:settings:v1");var s=r?JSON.parse(r):null;if(!s||s.liquidGlass!==true)document.documentElement.classList.add("no-glass")}catch(e){document.documentElement.classList.add("no-glass")}})()',
          }}
        />
        <Providers films={searchIndex} catalog={catalog}>
          <SiteHeader />
          <div id="app-shell">
            <main>{children}</main>
            <SiteFooter />
          </div>
          <Snowfall />
          <ScrollBlur />
        </Providers>
      </body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { preconnect } from "react-dom";
import "./globals.css";

import { Providers } from "@/components/layout/providers";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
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

// Inter — dedicated UI chrome face (navbar, tabs, buttons, inputs):
// tighter letterforms and better small-size legibility than the body face.
const inter = localFont({
  src: "./fonts/inter-variable.woff2",
  variable: "--font-inter",
  display: "swap",
  weight: "100 900",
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

async function buildSearchIndex(): Promise<SearchItem[]> {
  const catalog = await getFilms();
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
  const [searchIndex, catalog] = await Promise.all([buildSearchIndex(), getFilms()]);
  return (
    <html lang="en" data-scroll-behavior="smooth" data-theme="dark" className={`${satoshi.variable} ${jakarta.variable} ${inter.variable} ${manrope.variable} dark`}>
      <body className="min-h-screen bg-void font-sans text-bone antialiased">
        <Providers films={searchIndex} catalog={catalog}>
          <SiteHeader />
          <Snowfall />
          <main>{children}</main>
          <SiteFooter />
        </Providers>
      </body>
    </html>
  );
}

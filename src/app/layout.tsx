import type { Metadata } from "next";
import type { ReactNode } from "react";
import { IBM_Plex_Mono, Outfit, Syne } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { headers } from "next/headers";
import { LocationButton } from "@/components/LocationButton";
import { SignupForm } from "@/components/SignupForm";
import { SponsorBar } from "@/components/SponsorBar";
import { siteUrl } from "@/lib/format";
import { asCountry, resolveStore, storesByCountry } from "@/lib/location";
import { getActiveSponsor, getCatalog } from "@/lib/store";
import type { Country } from "@/lib/types";
import "./globals.css";

const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit" });
const syne = Syne({ subsets: ["latin"], variable: "--font-syne", weight: ["700", "800"] });
const plex = IBM_Plex_Mono({ subsets: ["latin"], variable: "--font-plex", weight: ["500", "600"] });

const description =
  "Foods ranked by grams of protein per US dollar. Checked shelf prices for gym-goers and budget meal prep in the US, UK, Canada, and the Philippines.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: "ProTh!nk — protein per dollar",
    template: "%s · ProTh!nk",
  },
  description,
  applicationName: "ProTh!nk",
  openGraph: {
    title: "ProTh!nk — protein per dollar",
    description,
    url: siteUrl(),
    siteName: "ProTh!nk",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "ProTh!nk — protein per dollar",
    description,
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${outfit.variable} ${syne.variable} ${plex.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-lime focus:px-3 focus:py-2">
          Skip to the board
        </a>
        <header className="sticky top-0 z-20 border-b-2 border-ink bg-paper/95 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4">
            <Link href="/" className="font-display text-2xl font-extrabold tracking-tight">
              ProTh<span className="text-coral">!</span>nk
            </Link>
            <nav className="flex items-center gap-3 text-sm font-semibold">
              <Link href="/cart">Cart</Link>
              <Link href="/submit">Submit</Link>
              <Link href="/sponsor">Sponsor</Link>
            </nav>
          </div>
          <div className="mx-auto flex max-w-5xl px-4 pb-2">
            <Suspense fallback={<div className="h-9 w-36 border-2 border-ink/20 bg-card" />}>
              <LiveLocation />
            </Suspense>
          </div>
        </header>
        <Suspense fallback={null}>
          <LiveSponsorBar />
        </Suspense>
        <main id="content" className="mx-auto w-full max-w-5xl flex-1 px-4 py-4 sm:py-6">
          {children}
        </main>
        <footer className="border-t-2 border-ink bg-card">
          <div className="mx-auto grid max-w-5xl gap-6 px-4 py-8 md:grid-cols-[1.2fr_1fr]">
            <div>
              <p className="font-display text-3xl font-extrabold">
                The Monday letter.
              </p>
              <p className="mt-2 max-w-md text-sm text-muted">
                Five lines, the price moves that actually got rechecked, and one way to cook them. No live FX, no invented grams.
              </p>
            </div>
            <SignupForm compact />
          </div>
          <div className="border-t-2 border-ink">
            <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-3 font-mono text-[11px] uppercase tracking-wide text-muted">
              <span>getprothink.com</span>
              <span>Protein per US dollar</span>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}

async function LiveLocation() {
  await connection();
  const [headerList, catalog] = await Promise.all([headers(), getCatalog()]);
  const grouped = storesByCountry(catalog.entries);
  const country = asCountry(headerList.get("x-prothink-country")) ?? "US";
  const available = grouped[country as Country];
  const store = resolveStore({ param: headerList.get("x-prothink-store"), available });
  return <LocationButton key={`${country}:${store}`} country={country} store={store} storesByCountry={grouped} />;
}

async function LiveSponsorBar() {
  await connection();
  const sponsor = await getActiveSponsor();
  if (!sponsor) return null;
  return <SponsorBar sponsor={sponsor} />;
}

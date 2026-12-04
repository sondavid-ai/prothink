import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { InquiryForm } from "@/components/InquiryForm";
import { getPublicStats, recordPageview } from "@/lib/store";

export const metadata: Metadata = {
  title: "Sponsor the board",
  description: "A $25 weekly sponsor bar on ProTh!nk, plus a Sponsored by line in the newsletter.",
};

export default function SponsorPage() {
  return (
    <Suspense fallback={<div className="h-40 border-2 border-ink/20" />}>
      <SponsorBody />
    </Suspense>
  );
}

function formatCount(value: number): string {
  return value.toLocaleString("en-US");
}

async function SponsorBody() {
  await connection();
  await recordPageview("/sponsor");
  const stats = await getPublicStats();
  const tracked = stats.source === "database";
  const figures = [stats.subscribers, stats.monthlyPageviews, stats.clicks].filter((value): value is number => value != null);
  const early = tracked && figures.length > 0 && figures.every((value) => value < 100);

  return (
    <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">$25 a week · media kit</p>
        <h1 className="mt-2 font-display text-4xl font-extrabold leading-none sm:text-5xl">
          Sit on the board. And in the letter.
        </h1>
        <p className="mt-4 max-w-xl text-base">
          One sponsor at a time. A closable bar on every phone, a Sponsored pick on the board when you have a product we already rank, and a Sponsored by line under the top 5.
        </p>

        {tracked ? (
          <dl className="mt-6 grid grid-cols-2 gap-px border-2 border-ink bg-ink">
            <Stat label="Subscribers" value={formatCount(stats.subscribers ?? 0)} tone="lime" />
            {stats.monthlyPageviews != null ? <Stat label="Pageviews this month" value={formatCount(stats.monthlyPageviews)} /> : null}
            {stats.clicks != null ? <Stat label="/go/ clicks" value={formatCount(stats.clicks)} /> : null}
            {stats.ctr != null ? <Stat label="Click-through" value={`${(stats.ctr * 100).toFixed(1)}%`} /> : null}
          </dl>
        ) : (
          <p className="mt-6 border-2 border-ink bg-card p-4 text-sm">
            Live subscribers, pageviews, and click counts show up here once the database is connected. This page does not print a stand-in number.
          </p>
        )}
        {early ? <p className="mt-3 text-sm">Early, honest numbers. They are counted, and they are still small.</p> : null}
        {tracked ? (
          <p className="mt-3 text-sm text-muted">
            Subscribers are newsletter signups. Pageviews are this calendar month. Clicks are /go/ redirects. Click-through is those clicks divided by this month&apos;s pageviews, and it stays off the page until there is a pageview to divide by.
          </p>
        ) : null}

        <h2 className="mt-8 font-display text-2xl font-bold">Where it sits</h2>
        <div className="mt-3 border-2 border-ink bg-ink px-3 py-3 text-paper">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-lime">Placement preview · sponsor bar</p>
          <p className="mt-2 text-sm text-lime">Your brand here. $25 a week, on every phone.</p>
        </div>
        <div className="mt-3 border-2 border-ink bg-card p-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">Placement preview · newsletter slot</p>
          <p className="mt-2 font-display text-xl font-bold">This week&apos;s top 5</p>
          <p className="mt-2 text-sm">1. The leading food, with its real grams per that country&apos;s unit.</p>
          <p className="mt-3 border-t-2 border-ink pt-3 text-sm">Sponsored by: your line goes here.</p>
        </div>
        <div className="mt-3 border-2 border-ink bg-lime p-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em]">Placement preview · sponsored pick</p>
          <p className="mt-2 font-display text-xl font-bold">Your ranked product</p>
          <p className="mt-1 text-sm">Sits at position 4, and only after the product is on the board. The grams on the card are the board&apos;s number.</p>
        </div>

        <ul className="mt-6 space-y-2 text-sm">
          <li>Sponsor bar on the home, food, cart, submit, and sponsor pages.</li>
          <li>Sponsored by line in the Resend broadcast.</li>
          <li>Every click is logged at /go/your-name before the redirect.</li>
          <li>A category, such as Snacks &amp; Bars, can be the sponsored slot. The price stays $25 a week.</li>
        </ul>
      </div>
      <div className="border-2 border-ink bg-card p-4 shadow-[4px_4px_0_#141414]">
        <h2 className="font-display text-2xl font-bold">Get in touch</h2>
        <div className="mt-4">
          <InquiryForm />
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, tone = "card" }: { label: string; value: string; tone?: "lime" | "card" }) {
  return (
    <div className={`px-4 py-4 ${tone === "lime" ? "bg-lime" : "bg-card"}`}>
      <dt className="font-mono text-[10px] uppercase tracking-wide">{label}</dt>
      <dd className="mt-1 font-mono text-3xl font-semibold">{value}</dd>
    </div>
  );
}

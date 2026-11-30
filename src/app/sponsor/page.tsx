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

async function SponsorBody() {
  await connection();
  await recordPageview("/sponsor");
  const stats = await getPublicStats();
  const database = stats.source === "database";

  return (
    <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">$25 a week</p>
        <h1 className="mt-2 font-display text-4xl font-extrabold leading-none sm:text-5xl">
          Sit on the board. And in the letter.
        </h1>
        <p className="mt-4 max-w-xl text-base">
          One sponsor at a time. A closable bar on every phone, and a Sponsored by line under the top 5 in the weekly email. Clicks go through a counted link.
        </p>
        <dl className="mt-6 grid grid-cols-2 gap-px border-2 border-ink bg-ink">
          <div className="bg-lime px-4 py-4">
            <dt className="font-mono text-[10px] uppercase tracking-wide">Subscribers</dt>
            <dd className="mt-1 font-mono text-3xl font-semibold">{stats.subscribers}</dd>
          </div>
          <div className="bg-card px-4 py-4">
            <dt className="font-mono text-[10px] uppercase tracking-wide">Pageviews this month</dt>
            <dd className="mt-1 font-mono text-3xl font-semibold">{stats.monthlyPageviews}</dd>
          </div>
        </dl>
        <p className="mt-3 text-sm text-muted">
          {database
            ? "Both numbers are counted in the database: newsletter signups, and pageviews this calendar month."
            : "The database is not connected, so both counts are zero. They are not estimates."}
        </p>
        <ul className="mt-6 space-y-2 text-sm">
          <li>Sponsor bar on the home, food, submit, and sponsor pages.</li>
          <li>Sponsored by line in the Resend broadcast.</li>
          <li>Every click is logged at /go/your-name before the redirect.</li>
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

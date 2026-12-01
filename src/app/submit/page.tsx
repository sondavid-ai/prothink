import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { SubmitForm } from "@/components/SubmitForm";
import { recordPageview } from "@/lib/store";

export const metadata: Metadata = {
  title: "Submit a price",
  description: "Send a food, a store price, and the protein on the label. It waits in a review queue.",
};

export default function SubmitPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={null}>
      <SubmitBody searchParams={searchParams} />
    </Suspense>
  );
}

async function SubmitBody({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const params = await searchParams;
  const storeValue = params.store;
  const defaultStore = Array.isArray(storeValue) ? storeValue[0] || "" : storeValue || "";
  await recordPageview("/submit");
  return (
    <div className="mx-auto max-w-xl">
      <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">Review queue</p>
      <h1 className="mt-2 font-display text-4xl font-extrabold leading-none">Send a shelf price.</h1>
      <p className="mt-3 text-sm text-muted">
        Store, country, package, protein on the label, and a link to the product or a photo of the receipt. Nothing here is published until it is checked.
      </p>
      <div className="mt-6">
        <SubmitForm defaultStore={defaultStore.slice(0, 80)} />
      </div>
    </div>
  );
}

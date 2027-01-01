import type { Metadata } from "next";
import { Suspense } from "react";
import { confirmSubscription } from "@/lib/actions/subscriptions";
import { TokenPage } from "@/lib/features/subscriptions/token-page";

export const metadata: Metadata = {
  title: "Confirm subscription",
  robots: { index: false },
  referrer: "no-referrer",
};

export default function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<p role="status">Loading…</p>}>
      <TokenPage
        title="Confirm subscription"
        button="Confirm"
        success="Your subscription is confirmed."
        action={confirmSubscription}
        params={searchParams}
      />
    </Suspense>
  );
}

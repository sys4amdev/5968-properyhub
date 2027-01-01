import type { Metadata } from "next";
import { Suspense } from "react";
import { unsubscribe } from "@/lib/actions/subscriptions";
import { TokenPage } from "@/lib/features/subscriptions/token-page";

export const metadata: Metadata = {
  title: "Unsubscribe",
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
        title="Unsubscribe"
        button="Unsubscribe me"
        success="You have been unsubscribed."
        action={unsubscribe}
        params={searchParams}
      />
    </Suspense>
  );
}

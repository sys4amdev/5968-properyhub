import { setNewListingEmails } from "@/lib/actions/settings";
import { Button } from "@/components/ui/button";
import { getDb } from "@/db";
import { settings } from "@/db/schema";
import { emailStatus } from "@/lib/features/settings/email-status";
import { SettingsForm } from "@/lib/features/settings/settings-form";
import { requireAdmin } from "@/lib/auth";
import { Skeleton } from "@/components/ui/skeleton";
import { Suspense } from "react";

async function Settings() {
  await requireAdmin();
  const [{ on, today, queued }, [row]] = await Promise.all([
    emailStatus(),
    getDb().select().from(settings).limit(1),
  ]);
  const values = Object.fromEntries(
    Object.entries({ ...row, ...row?.socialLinks }).filter(
      (entry): entry is [string, string] => typeof entry[1] === "string",
    ),
  );

  return (
    <div className="grid justify-items-start gap-3">
      <h1 className="text-2xl font-semibold">Settings</h1>
      <h2 className="font-semibold">
        Email subscribers about new listings: {on ? "Yes" : "No"}
      </h2>
      <p className="text-muted-foreground">
        Sent today: {today} of 100. Queued: {queued}.
      </p>
      <form action={setNewListingEmails}>
        <input type="hidden" name="on" value={String(!on)} />
        <Button type="submit">
          {on ? "Turn off and pause the queue" : "Turn on"}
        </Button>
      </form>
      <SettingsForm values={values} />
    </div>
  );
}

function SettingsFallback() {
  return (
    <div
      role="status"
      aria-label="Loading settings"
      className="grid justify-items-start gap-3"
    >
      {/* Page heading */}
      <Skeleton className="h-8 w-32" />

      {/* Email subscription setting */}
      <Skeleton className="h-6 w-72 max-w-full" />

      {/* Daily email statistics */}
      <Skeleton className="h-5 w-64 max-w-full" />

      {/* Toggle button */}
      <Skeleton className="h-10 w-48 max-w-full rounded-md" />

      {/* Screen reader announcement */}
      <span className="sr-only">Loading settings...</span>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<SettingsFallback />}>
      <Settings />
    </Suspense>
  );
}

import { Suspense } from "react";

import { PropertyForm } from "@/lib/features/properties/property-form";
import { emptyProperty } from "@/lib/features/properties/schema";
import { requireAdmin } from "@/lib/auth";

/**
 * Protected property creation form.
 *
 * Authentication runs inside the Suspense boundary.
 */
async function NewPropertyContent() {
  await requireAdmin();

  return (
    <div className="grid gap-4">
      <h1 className="text-2xl font-semibold">Add property</h1>

      <p className="text-muted-foreground">
        Save the draft first, then add images.
      </p>

      <PropertyForm id={null} values={emptyProperty} />
    </div>
  );
}

/**
 * Loading state while administrator access is verified.
 */
function NewPropertyLoading() {
  return (
    <div role="status" className="grid gap-4">
      <div className="h-8 w-48 animate-pulse rounded-md bg-muted" />

      <div className="h-5 w-72 max-w-full animate-pulse rounded-md bg-muted" />

      <div className="grid gap-4 pt-4">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="h-12 animate-pulse rounded-md bg-muted" />
        ))}
      </div>

      <span className="sr-only">Loading property form...</span>
    </div>
  );
}

/**
 * Page shell.
 */
export default function NewPropertyPage() {
  return (
    <Suspense fallback={<NewPropertyLoading />}>
      <NewPropertyContent />
    </Suspense>
  );
}

import { PropertyForm } from "@/lib/features/properties/property-form";
import { emptyProperty } from "@/lib/features/properties/schema";
import { requireAdmin } from "@/lib/auth";

export default async function NewPropertyPage() {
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

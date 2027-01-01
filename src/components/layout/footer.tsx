import { VisitorForm } from "@/lib/features/subscriptions/visitor-form";
import Link from "next/link";

function SiteFooter() {
  return (
    <footer className="border-t px-4 py-6 text-center text-sm text-muted-foreground">
      <section aria-label="Subscribe" className="mx-auto mb-6 max-w-md">
        <VisitorForm />
      </section>
      <p>5968 Investment Limited</p>
      <nav aria-label="Legal" className="mt-2 flex justify-center gap-4">
        <Link className="underline" href="/privacy">
          Privacy Policy
        </Link>
      </nav>
    </footer>
  );
}

export default SiteFooter;

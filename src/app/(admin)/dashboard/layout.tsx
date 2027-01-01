import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";

import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";
import { Toaster } from "sonner";

export const instant = false;

export const metadata: Metadata = {
  title: "Dashboard",
  robots: {
    index: false,
    follow: false,
  },
};

const links = [
  { href: "/dashboard", label: "Overview" },
  { href: "/dashboard/properties", label: "Properties" },
  { href: "/dashboard/enquiries", label: "Enquiries" },
  { href: "/dashboard/subscribers", label: "Subscribers" },
  { href: "/dashboard/comments", label: "Comments" },
  { href: "/dashboard/admins", label: "Admin Users" },
  { href: "/dashboard/settings", label: "Settings" },
  { href: "/dashboard/emails", label: "Email Logs" },
  { href: "/dashboard/logs", label: "Activity Logs" },
];

function DashboardNavigation() {
  return (
    <nav aria-label="Dashboard" className="flex w-full flex-wrap gap-1">
      {links.map((link) => (
        <Button
          key={link.href}
          variant="ghost"
          size="sm"
          nativeButton={false}
          render={<Link href={link.href}>{link.label}</Link>}
        />
      ))}
    </nav>
  );
}

function DashboardLoading() {
  return (
    <div role="status" className="py-8 text-sm text-muted-foreground">
      Loading dashboard...
    </div>
  );
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh">
      <header className="flex flex-wrap items-center gap-2 border-b px-4 py-3">
        <span className="mr-auto font-semibold">5968-PropertyHub Admin</span>
        <ThemeToggle />
        <DashboardNavigation />
      </header>

      <main className="p-4 md:p-8">
        <Suspense fallback={<DashboardLoading />}>{children}</Suspense>
      </main>
      <Toaster />
    </div>
  );
}

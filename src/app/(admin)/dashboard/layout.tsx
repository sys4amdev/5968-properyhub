import { SignOutButton } from "@clerk/nextjs";
import type { Metadata } from "next";
import Link from "next/link";
import React, { Suspense } from "react";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Dashboard",
  robots: { index: false, follow: false },
};

const links = [
  { href: "/dashboard", label: "Overview" },
  { href: "/dashboard/admins", label: "Admin Users" },
  { href: "/dashboard/logs", label: "Activity Logs" },
  { href: "/dashboard/properties", label: "Properties" },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh">
      <header className="flex flex-wrap items-center gap-2 border-b px-4 py-3">
        <span className="mr-auto font-semibold">5968-PropertyHub Admin</span>
        <ThemeToggle />
        <Suspense
          fallback={
            <Button variant="outline" size="sm" disabled>
              Sign out
            </Button>
          }
        >
          <SignOutButton>
            <Button variant="outline" size="sm">
              Sign out
            </Button>
          </SignOutButton>
        </Suspense>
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
      </header>
      <main className="p-4 md:p-8">
        <Suspense fallback={<p role="status">Loading…</p>}>{children}</Suspense>
      </main>
    </div>
  );
}

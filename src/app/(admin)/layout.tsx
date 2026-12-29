import type { Metadata } from "next";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import React from "react";

export const metadata: Metadata = {
  title: "Dashboard",
  robots: { index: false, follow: false },
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh">
      <header className="flex items-center justify-between border-b px-4 py-3">
        <span className="font-semibold">5968-PropertyHub Admin</span>
        <ThemeToggle />
      </header>
      <main className="p-4 md:p-8">{children}</main>
    </div>
  );
}

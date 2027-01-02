import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { Toaster } from "sonner";

import { ThemeToggle } from "@/components/layout/theme-toggle";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { DashboardSidebar } from "@/lib/features/dashboard/dashboard-sidebar";

export const instant = false;

export const metadata: Metadata = {
  title: "Dashboard",
  robots: {
    index: false,
    follow: false,
  },
};

function DashboardLoading() {
  return (
    <div role="status" className="py-8 text-sm text-muted-foreground">
      Loading dashboard...
    </div>
  );
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <TooltipProvider>
      <SidebarProvider>
        {/* usePathname needs a Suspense boundary on dynamic routes. */}
        <Suspense>
          <DashboardSidebar />
        </Suspense>

        <SidebarInset className="min-w-0">
          <header className="flex items-center gap-2 border-b px-4 py-3">
            <SidebarTrigger />
            <span className="mr-auto font-semibold">Admin</span>
            <ThemeToggle />
          </header>

          <div className="p-4 md:p-8">
            <Suspense fallback={<DashboardLoading />}>{children}</Suspense>
          </div>
        </SidebarInset>
      </SidebarProvider>
      <Toaster />
    </TooltipProvider>
  );
}

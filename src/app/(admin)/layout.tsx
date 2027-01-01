import { ClerkProvider } from "@clerk/nextjs";
import React, { Suspense } from "react";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<div className="min-h-dvh" />}>
      <ClerkProvider
        signInUrl="/sign-in"
        signInFallbackRedirectUrl="/dashboard"
        afterSignOutUrl="/sign-in"
        dynamic
      >
        {children}
      </ClerkProvider>
    </Suspense>
  );
}

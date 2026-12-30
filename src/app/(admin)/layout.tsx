import { ClerkProvider } from "@clerk/nextjs";

export default function AdminLayout({ children }: LayoutProps<"/">) {
  return (
    <ClerkProvider
      signInUrl="/sign-in"
      signInFallbackRedirectUrl="/dashboard"
      afterSignOutUrl="/sign-in"
      dynamic
    >
      {children}
    </ClerkProvider>
  );
}

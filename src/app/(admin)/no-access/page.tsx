import { SignOutButton } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";

export default function NoAccessPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-4 text-center">
      <h1 className="text-2xl font-semibold">
        This account has no dashboard access
      </h1>
      <SignOutButton>
        <Button>Sign out</Button>
      </SignOutButton>
    </main>
  );
}

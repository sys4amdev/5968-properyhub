import Loading from "@/app/loading";
import { SignIn } from "@clerk/nextjs";
import { Suspense } from "react";

export default function SignInPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <Suspense fallback={<Loading />}>
        <SignIn />
      </Suspense>
    </main>
  );
}

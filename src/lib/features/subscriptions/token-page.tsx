import Link from "next/link";
import { Button } from "@/components/ui/button";

type Props = {
  title: string;
  button: string;
  success: string;
  action: (form: FormData) => Promise<void>;
  params: Promise<Record<string, string | string[] | undefined>>;
};

// Acting only on a button press stops email scanners from confirming or unsubscribing.
export async function TokenPage({
  title,
  button,
  success,
  action,
  params,
}: Props) {
  const { token, result } = await params;
  return (
    <div className="grid justify-items-start gap-4">
      <h1 className="text-2xl font-semibold">{title}</h1>
      {result === "ok" ? (
        <p role="status">{success}</p>
      ) : typeof token === "string" ? (
        <form action={action}>
          <input type="hidden" name="token" value={token} />
          <Button type="submit">{button}</Button>
        </form>
      ) : (
        <p role="alert">This link is invalid or has expired.</p>
      )}
      <Button
        nativeButton={false}
        variant="outline"
        render={<Link href="/">View properties</Link>}
      />
    </div>
  );
}

"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { setEnquiryStatus } from "@/lib/actions/manage";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";

function useAction() {
  const [pending, start] = useTransition();
  const run = (action: () => Promise<{ error?: string }>) =>
    start(async () => {
      const result = await action().catch(() => ({
        error: "Something went wrong",
      }));
      if (result.error) toast.error(result.error);
      else toast.success("Done");
    });
  return { pending, run };
}

export function ConfirmButton({
  label,
  description,
  action,
}: {
  label: string;
  description: string;
  action: () => Promise<{ error?: string }>;
}) {
  const { pending, run } = useAction();
  return (
    <AlertDialog>
      <AlertDialogTrigger
        render={
          <Button size="sm" variant="outline" disabled={pending}>
            {label}
          </Button>
        }
      />

      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{label}?</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={() => run(action)}>
            {label}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function EnquiryStatus({ id, status }: { id: string; status: string }) {
  const { pending, run } = useAction();
  return (
    <NativeSelect
      key={status}
      aria-label="Enquiry status"
      defaultValue={status}
      disabled={pending}
      onChange={(event) => {
        const value = event.target.value;
        run(() => setEnquiryStatus(id, value));
      }}
    >
      {["new", "read", "responded", "closed"].map((value) => (
        <NativeSelectOption key={value} value={value}>
          {value[0].toUpperCase() + value.slice(1)}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  );
}

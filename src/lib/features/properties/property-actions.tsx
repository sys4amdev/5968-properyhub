"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { changeProperty, deleteProperty } from "@/lib/actions/properties";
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

type Props = {
  id: string;
  isPublished: boolean;
  isArchived: boolean;
  featured: boolean;
  publishNote: string;
};

export function PropertyActions({
  id,
  isPublished,
  isArchived,
  featured,
  publishNote,
}: Props) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const run = (action: Parameters<typeof changeProperty>[1]) =>
    start(async () => setError((await changeProperty(id, action)).error ?? ""));

  const confirm = (
    label: string,
    description: string,
    onConfirm: () => void,
  ) => (
    <AlertDialog>
      <AlertDialogTrigger
        render={
          <Button variant="outline" disabled={pending}>
            {label}
          </Button>
        }
      />

      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{label} this property?</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>{label}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );

  return (
    <div className="flex flex-wrap items-center gap-2">
      {!isArchived &&
        (isPublished
          ? confirm("Unpublish", "It will be hidden from the website.", () =>
              run("unpublish"),
            )
          : confirm(
              "Publish",
              `It will be visible to everyone. ${publishNote}`,
              () => run("publish"),
            ))}
      {isPublished && !isArchived && (
        <Button
          variant="outline"
          disabled={pending}
          onClick={() => run(featured ? "unfeature" : "feature")}
        >
          {featured ? "Remove from featured" : "Feature"}
        </Button>
      )}
      {isArchived ? (
        <Button
          variant="outline"
          disabled={pending}
          onClick={() => run("restore")}
        >
          Restore
        </Button>
      ) : (
        confirm("Archive", "It will be hidden until you restore it.", () =>
          run("archive"),
        )
      )}
      {confirm(
        "Delete",
        "This permanently deletes the listing, its files and comments.",
        () =>
          start(async () => {
            const result = await deleteProperty(id);
            if (result.error) setError(result.error);
            else router.push("/dashboard/properties");
          }),
      )}
      <p role="alert" className="text-sm text-destructive">
        {error}
      </p>
    </div>
  );
}

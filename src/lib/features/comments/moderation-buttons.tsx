"use client";

import { useState, useTransition } from "react";
import { moderateComment } from "@/lib/actions/comments";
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

export function ModerationButtons({
  id,
  approved,
}: {
  id: string;
  approved: boolean;
}) {
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const run = (action: "approve" | "delete") =>
    start(async () =>
      setError((await moderateComment({ id, action })).error ?? ""),
    );

  return (
    <div className="flex gap-2">
      {!approved && (
        <Button size="sm" disabled={pending} onClick={() => run("approve")}>
          Approve
        </Button>
      )}
      <AlertDialog>
        <AlertDialogTrigger
          render={
            <Button size="sm" variant="outline" disabled={pending}>
              Delete
            </Button>
          }
        />

        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this comment?</AlertDialogTitle>
            <AlertDialogDescription>
              This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => run("delete")}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <p role="alert" className="text-sm text-destructive">
        {error}
      </p>
    </div>
  );
}

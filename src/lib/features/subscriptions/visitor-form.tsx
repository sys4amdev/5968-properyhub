"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useId, useState } from "react";
import { useForm } from "react-hook-form";
import { submitVisitor } from "@/lib/actions/subscriptions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { commentSchema, subscriberSchema, type VisitorInput } from "./schema";

export function VisitorForm({ propertyId }: { propertyId?: string }) {
  const prefix = useId();
  const [result, setResult] = useState<{ ok: boolean; message: string }>();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<VisitorInput>({
    resolver: zodResolver(propertyId ? commentSchema : subscriberSchema),
    defaultValues: { name: "", email: "", comment: "", website: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    setResult(undefined);
    try {
      const response = await submitVisitor(values, propertyId);
      setResult(response);
      if (response.ok) reset();
    } catch {
      setResult({
        ok: false,
        message: "Something went wrong. Please try again.",
      });
    }
  });

  return (
    <form
      onSubmit={onSubmit}
      className="grid max-w-md gap-3 text-left"
      noValidate
    >
      {(["name", "email"] as const).map((name) => (
        <div key={name} className="grid gap-1">
          <Label htmlFor={prefix + name}>
            {name === "name" ? "Name" : "Email"}
          </Label>
          <Input
            id={prefix + name}
            type={name === "email" ? "email" : "text"}
            autoComplete={name}
            aria-invalid={!!errors[name]}
            {...register(name)}
          />
          <p className="text-sm text-destructive">{errors[name]?.message}</p>
        </div>
      ))}
      {propertyId && (
        <div className="grid gap-1">
          <Label htmlFor={`${prefix}comment`}>Comment</Label>
          <Textarea
            id={`${prefix}comment`}
            rows={4}
            aria-invalid={!!errors.comment}
            {...register("comment")}
          />
          <p className="text-sm text-destructive">{errors.comment?.message}</p>
        </div>
      )}
      <input
        type="text"
        className="hidden"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        {...register("website")}
      />
      <p className="text-sm text-muted-foreground">
        {propertyId
          ? "Posting a comment also asks you to subscribe to new property emails. "
          : "We will email you about new properties. "}
        Nothing is sent until you confirm by email. See our{" "}
        <Link className="underline" href="/privacy">
          Privacy Policy
        </Link>
        .
      </p>
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Sending…" : propertyId ? "Post comment" : "Subscribe"}
      </Button>
      <p role="status" className="text-sm">
        {result?.message}
      </p>
    </form>
  );
}

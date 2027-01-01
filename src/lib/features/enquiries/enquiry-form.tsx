"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { sendContactMessage, sendEnquiry } from "@/lib/actions/enquiries";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { enquirySchema, type EnquiryInput } from "./schema";

const fields = [
  { name: "name", label: "Name", type: "text", autoComplete: "name" },
  { name: "email", label: "Email", type: "email", autoComplete: "email" },
  { name: "phone", label: "Phone", type: "tel", autoComplete: "tel" },
] as const;

export function EnquiryForm({ propertyId }: { propertyId?: string }) {
  const [result, setResult] = useState<{ ok: boolean; message: string }>();
  const [submissionId, setSubmissionId] = useState<string>();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<EnquiryInput>({
    resolver: zodResolver(enquirySchema),
    defaultValues: { name: "", email: "", phone: "", message: "", website: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    setResult(undefined);
    // The same ID is reused on retry, so one enquiry is stored once.
    const id = submissionId ?? crypto.randomUUID();
    setSubmissionId(id);
    try {
      const response = propertyId
        ? await sendEnquiry(values, propertyId, id)
        : await sendContactMessage(values);
      setResult(response);
      if (response.ok) {
        setSubmissionId(undefined);
        reset();
      }
    } catch {
      setResult({
        ok: false,
        message: "Something went wrong. Please try again.",
      });
    }
  });

  return (
    <form onSubmit={onSubmit} className="grid gap-3" noValidate>
      {fields.map(({ name, label, ...props }) => (
        <div key={name} className="grid gap-1">
          <Label htmlFor={name}>{label}</Label>
          <Input
            id={name}
            aria-invalid={!!errors[name]}
            {...props}
            {...register(name)}
          />
          <p className="text-sm text-destructive">{errors[name]?.message}</p>
        </div>
      ))}
      <div className="grid gap-1">
        <Label htmlFor="message">Message</Label>
        <Textarea
          id="message"
          rows={5}
          aria-invalid={!!errors.message}
          {...register("message")}
        />
        <p className="text-sm text-destructive">{errors.message?.message}</p>
      </div>
      <input
        type="text"
        className="hidden"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        {...register("website")}
      />
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Sending…" : "Send"}
      </Button>
      <p
        role="status"
        className={
          result?.ok === false ? "text-sm text-destructive" : "text-sm"
        }
      >
        {result?.message}
      </p>
    </form>
  );
}

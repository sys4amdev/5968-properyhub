"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { updateImage } from "@/lib/actions/properties";
import { removeUpload } from "@/lib/actions/uploads";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UPLOAD_RULES, type UploadKind } from "@/lib/constants/uploads";
import { uploadFile } from "./upload-file";

type Props = {
  propertyId: string;
  images: { id: string; url: string; altText: string; isPrimary: boolean }[];
  documents: { id: string; originalName: string }[];
};

export function MediaManager({ propertyId, images, documents }: Props) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const run = (task: () => Promise<{ error?: string } | void>) =>
    start(async () => {
      setError("");
      const result = await task().catch(() => ({
        error: "Something went wrong. Please try again.",
      }));
      if (result?.error) setError(result.error);
      router.refresh();
    });

  const picker = (kind: UploadKind, label: string) => (
    <div className="grid max-w-sm gap-1">
      <Label htmlFor={kind}>{label}</Label>
      <Input
        id={kind}
        type="file"
        multiple
        disabled={pending}
        accept={UPLOAD_RULES[kind].types.join(",")}
        onChange={(event) => {
          const input = event.currentTarget;
          const files = [...(input.files ?? [])];
          run(async () => {
            for (const file of files) {
              const result = await uploadFile(propertyId, kind, file);
              if (result.error) return result;
            }
          });
          input.value = "";
        }}
      />
    </div>
  );

  return (
    <section className="grid max-w-3xl gap-4">
      <h2 className="text-xl font-semibold">Images and documents</h2>
      {picker("image", "Add images (up to 6, 5 MB each)")}
      <ul className="grid gap-4 sm:grid-cols-2">
        {images.map((image, index) => (
          <li key={image.id} className="grid gap-2">
            <div className="relative aspect-4/3 overflow-hidden rounded-lg bg-muted">
              <Image
                src={image.url}
                alt={image.altText}
                fill
                className="object-cover"
                sizes="(min-width: 640px) 380px, 100vw"
              />
            </div>
            <Input
              aria-label="Alt text"
              placeholder="Describe the image"
              defaultValue={image.altText}
              maxLength={200}
              onBlur={(event) => {
                const altText = event.currentTarget.value;
                if (altText !== image.altText)
                  run(() => updateImage(image.id, { altText }));
              }}
            />
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={pending || image.isPrimary}
                onClick={() =>
                  run(() => updateImage(image.id, { primary: true }))
                }
              >
                {image.isPrimary ? "Primary" : "Make primary"}
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={pending || index === 0}
                onClick={() =>
                  run(() => updateImage(image.id, { moveUp: true }))
                }
              >
                Move earlier
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={pending}
                onClick={() =>
                  run(() => removeUpload({ kind: "image", id: image.id }))
                }
              >
                Remove
              </Button>
            </div>
          </li>
        ))}
      </ul>
      {picker("document", "Add documents (PDF, DOC, DOCX, 10 MB each)")}
      <ul className="grid gap-2">
        {documents.map((file) => (
          <li key={file.id} className="flex items-center justify-between gap-2">
            <span className="truncate">{file.originalName}</span>
            <Button
              size="sm"
              variant="outline"
              disabled={pending}
              onClick={() =>
                run(() => removeUpload({ kind: "document", id: file.id }))
              }
            >
              Remove
            </Button>
          </li>
        ))}
      </ul>
      <p role="status" className="text-sm">
        {pending ? "Working…" : ""}
      </p>
      <p role="alert" className="text-sm text-destructive">
        {error}
      </p>
    </section>
  );
}

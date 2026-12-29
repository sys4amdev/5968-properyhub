import { attachUpload, requestUpload } from "@/lib/actions/uploads";
import type { UploadKind } from "@/lib/constants/uploads";

// Sends the file straight to R2, then asks the server to verify and attach it.
export async function uploadFile(
  propertyId: string,
  kind: UploadKind,
  file: File,
) {
  const signed = await requestUpload({
    propertyId,
    kind,
    type: file.type,
    size: file.size,
  });
  if (!signed.ok) return { error: signed.error };

  const response = await fetch(signed.url, {
    method: "PUT",
    body: file,
    headers: { "Content-Type": file.type },
  }).catch(() => null);
  if (!response?.ok)
    return { error: "Upload failed. Check your connection and try again." };

  return attachUpload({ propertyId, kind, key: signed.key, name: file.name });
}

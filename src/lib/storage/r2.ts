import "server-only";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
  ListObjectsV2Command,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

function env(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value;
}

const client = () =>
  new S3Client({
    region: "auto",
    endpoint: `https://${env("R2_ACCOUNT_ID")}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: env("R2_ACCESS_KEY_ID"),
      secretAccessKey: env("R2_SECRET_ACCESS_KEY"),
    },
    // Default SDK checksums break browser uploads through signed URLs.
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });

export const signUpload = (key: string, type: string, size: number) =>
  getSignedUrl(
    client(),
    new PutObjectCommand({
      Bucket: env("R2_UPLOAD_BUCKET"),
      Key: key,
      ContentType: type,
      ContentLength: size,
    }),
    {
      expiresIn: 300,
      signableHeaders: new Set(["content-type", "content-length"]),
    },
  );

export async function readUpload(key: string, maxBytes: number) {
  const target = { Bucket: env("R2_UPLOAD_BUCKET"), Key: key };
  const { ContentLength = 0 } = await client().send(
    new HeadObjectCommand(target),
  );
  if (ContentLength < 1 || ContentLength > maxBytes) return null;
  const { Body } = await client().send(new GetObjectCommand(target));
  return Body ? Buffer.from(await Body.transformToByteArray()) : null;
}

// Publishes the exact bytes that were verified, so a later upload cannot swap them.
export async function publishFile(
  key: string,
  body: Buffer,
  type: string,
  downloadName?: string,
) {
  await client().send(
    new PutObjectCommand({
      Bucket: env("R2_MEDIA_BUCKET"),
      Key: key,
      Body: body,
      ContentType: type,
      CacheControl: "public, max-age=31536000, immutable",
      ContentDisposition: downloadName
        ? `attachment; filename*=UTF-8''${encodeURIComponent(downloadName)}`
        : undefined,
    }),
  );
  return `${env("R2_PUBLIC_URL").replace(/\/$/, "")}/${key}`;
}

// A failed delete is logged, not thrown: the database change has already happened.
export async function deleteFile(bucket: "upload" | "media", key: string) {
  try {
    const Bucket = env(
      bucket === "upload" ? "R2_UPLOAD_BUCKET" : "R2_MEDIA_BUCKET",
    );
    await client().send(new DeleteObjectCommand({ Bucket, Key: key }));
  } catch (error) {
    console.error("R2 delete failed", key, error);
  }
}

export async function listMedia() {
  const files: { key: string; modified: Date }[] = [];
  let token: string | undefined;
  do {
    const page = await client().send(
      new ListObjectsV2Command({
        Bucket: env("R2_MEDIA_BUCKET"),
        Prefix: "properties/",
        ContinuationToken: token,
      }),
    );
    for (const item of page.Contents ?? []) {
      if (item.Key && item.LastModified)
        files.push({ key: item.Key, modified: item.LastModified });
    }
    token = page.NextContinuationToken;
  } while (token);
  return files;
}

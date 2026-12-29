import "server-only";

import { DeleteObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { normalizePhotoPublicUrl } from "./photo-public-url";

// Product photos live in Cloudflare R2, which speaks the S3 protocol.
//
// Settings (in .env.local / .env locally, and in Vercel's environment variables):
//   R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, R2_PUBLIC_URL
//
// Uploads go straight from the admin's browser to R2 using a short-lived signed
// link, so big photos never pass through the site's own server.

function settings() {
  const s = {
    accountId: process.env.R2_ACCOUNT_ID,
    accessKeyId: process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
    bucket: process.env.R2_BUCKET,
    publicUrl: normalizePhotoPublicUrl(process.env.R2_PUBLIC_URL),
  };
  const missing = Object.entries(s)
    .filter(([, v]) => !v)
    .map(([k]) => k);
  if (missing.length) throw new Error(`Photo storage settings missing: ${missing.join(", ")}.`);
  return s as { [K in keyof typeof s]: string };
}

// Created on first use, so `next build` needs no settings.
const globalForR2 = globalThis as unknown as { r2?: { client: S3Client; bucket: string; publicUrl: string } };

function r2() {
  if (!globalForR2.r2) {
    const s = settings();
    globalForR2.r2 = {
      client: new S3Client({
        region: "auto",
        // Upload links must not carry a checksum of an empty body: the browser
        // sends the photo, not what the link was signed for.
        requestChecksumCalculation: "WHEN_REQUIRED",
        responseChecksumValidation: "WHEN_REQUIRED",
        endpoint: `https://${s.accountId}.r2.cloudflarestorage.com`,
        credentials: { accessKeyId: s.accessKeyId, secretAccessKey: s.secretAccessKey },
      }),
      bucket: s.bucket,
      publicUrl: s.publicUrl,
    };
  }
  return globalForR2.r2;
}

export const PHOTO_TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" } as const;
export type PhotoType = keyof typeof PHOTO_TYPES;
export const MAX_PHOTO_BYTES = 15 * 1024 * 1024;

/**
 * A link the browser can upload one photo to, valid for 5 minutes, and the
 * public address the photo will have afterwards.
 */
export async function photoUploadLink(folder: string, type: PhotoType) {
  const { client, bucket, publicUrl } = r2();
  const key = `${folder}/${crypto.randomUUID()}.${PHOTO_TYPES[type]}`;
  const uploadUrl = await getSignedUrl(
    client,
    new PutObjectCommand({ Bucket: bucket, Key: key, ContentType: type, CacheControl: "public, max-age=31536000, immutable" }),
    { expiresIn: 300, signableHeaders: new Set(["content-type"]) },
  );
  return { key, uploadUrl, publicUrl: `${publicUrl}/${key}` };
}

/** Removes a photo. Only for addresses in this bucket. */
export async function deletePhoto(url: string) {
  const { client, bucket, publicUrl } = r2();
  let candidate: string | undefined;
  try {
    candidate = normalizePhotoPublicUrl(url);
  } catch {
    return;
  }
  if (!candidate?.startsWith(`${publicUrl}/`)) return;
  await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: candidate.slice(publicUrl.length + 1) }));
}

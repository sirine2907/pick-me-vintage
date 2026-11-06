import "server-only";
import { LocalStorage } from "./local";
import { S3Storage } from "./s3";
import type { StorageDriver } from "./types";
import { VercelBlobStorage } from "./vercel-blob";

export type { StorageDriver } from "./types";

let driver: StorageDriver | undefined;

/**
 * Uploaded files go through this interface so the app does not care where
 * they live: local disk in development, Vercel Blob or any S3-compatible
 * bucket (AWS S3, Cloudflare R2, MinIO...) in production.
 */
export function storage(): StorageDriver {
  if (!driver) {
    const name = process.env.STORAGE_DRIVER;
    if (name === "blob") driver = VercelBlobStorage.fromEnv();
    else if (name === "s3") driver = S3Storage.fromEnv();
    else driver = LocalStorage.fromEnv();
  }
  return driver;
}

/** Public URL for a stored object, usable as a next/image `src`. */
export function mediaUrl(key: string): string {
  return storage().publicUrl(key);
}

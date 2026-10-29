import "server-only";
import { LocalStorage } from "./local";
import { S3Storage } from "./s3";
import type { StorageDriver } from "./types";

export type { StorageDriver } from "./types";

let driver: StorageDriver | undefined;

/**
 * Uploaded files go through this interface so the app does not care where
 * they live: local disk in development, any S3-compatible bucket (AWS S3,
 * Cloudflare R2, MinIO...) in production.
 */
export function storage(): StorageDriver {
  if (!driver) {
    driver = process.env.STORAGE_DRIVER === "s3" ? S3Storage.fromEnv() : LocalStorage.fromEnv();
  }
  return driver;
}

/** Public URL for a stored object, usable as a next/image `src`. */
export function mediaUrl(key: string): string {
  return storage().publicUrl(key);
}

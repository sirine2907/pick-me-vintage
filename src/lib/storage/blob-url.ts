/**
 * Public base URL of the Vercel Blob store, used to build photo URLs and by
 * next.config (images + CSP). Kept free of imports so next.config can load it.
 */
export function blobBaseUrl(): string | null {
  if (process.env.BLOB_PUBLIC_URL) return process.env.BLOB_PUBLIC_URL.replace(/\/$/, "");
  // Tokens look like "vercel_blob_rw_<storeId>_<secret>".
  const storeId = process.env.BLOB_READ_WRITE_TOKEN?.split("_")[3];
  return storeId ? `https://${storeId.toLowerCase()}.public.blob.vercel-storage.com` : null;
}

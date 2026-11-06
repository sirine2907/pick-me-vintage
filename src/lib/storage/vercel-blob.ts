import { del, put } from "@vercel/blob";
import { blobBaseUrl } from "./blob-url";
import { assertSafeKey, type StorageDriver } from "./types";

/**
 * Vercel Blob (public store). Vercel's servers have no disk that survives a
 * deploy, so uploaded photos live here in production.
 *
 * Needs BLOB_READ_WRITE_TOKEN (added by Vercel when the store is connected to
 * the project). BLOB_PUBLIC_URL is optional: by default it is worked out from
 * the token, e.g. https://abc123.public.blob.vercel-storage.com
 */
export class VercelBlobStorage implements StorageDriver {
  constructor(
    private readonly token: string,
    private readonly publicBaseUrl: string,
  ) {}

  static fromEnv() {
    const token = process.env.BLOB_READ_WRITE_TOKEN;
    if (!token) throw new Error("STORAGE_DRIVER=blob needs BLOB_READ_WRITE_TOKEN");
    return new VercelBlobStorage(token, blobBaseUrl() ?? "");
  }

  async put(key: string, body: Buffer, contentType: string) {
    assertSafeKey(key);
    await put(key, body, {
      access: "public",
      contentType,
      token: this.token,
      addRandomSuffix: false,
      cacheControlMaxAge: 60 * 60 * 24 * 365,
    });
  }

  async get(key: string) {
    assertSafeKey(key);
    const res = await fetch(this.publicUrl(key));
    if (!res.ok) return null;
    return {
      body: Buffer.from(await res.arrayBuffer()),
      contentType: res.headers.get("content-type") ?? "application/octet-stream",
    };
  }

  async delete(key: string) {
    assertSafeKey(key);
    await del(this.publicUrl(key), { token: this.token });
  }

  publicUrl(key: string) {
    return `${this.publicBaseUrl}/${key}`;
  }
}

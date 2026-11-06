import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { CONTENT_TYPES, assertSafeKey, type StorageDriver } from "./types";

/** Stores files on disk and serves them through the `/media/[...key]` route. */
export class LocalStorage implements StorageDriver {
  constructor(private readonly root: string) {}

  static fromEnv() {
    return new LocalStorage(
      path.resolve(/*turbopackIgnore: true*/ process.env.STORAGE_LOCAL_DIR ?? "./storage"),
    );
  }

  private resolve(key: string) {
    assertSafeKey(key);
    const full = path.resolve(this.root, key);
    if (!full.startsWith(this.root + path.sep)) throw new Error("Key escapes storage root");
    return full;
  }

  async put(key: string, body: Buffer) {
    const file = this.resolve(key);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, body);
  }

  async get(key: string) {
    try {
      const body = await readFile(this.resolve(key));
      const ext = key.split(".").pop() ?? "";
      return { body, contentType: CONTENT_TYPES[ext] ?? "application/octet-stream" };
    } catch {
      return null;
    }
  }

  async delete(key: string) {
    await rm(this.resolve(key), { force: true });
  }

  publicUrl(key: string) {
    return `/media/${key}`;
  }
}

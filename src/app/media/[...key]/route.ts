import { storage } from "@/lib/storage";

/**
 * Serves files from the local storage driver. With the S3 driver, image URLs
 * point straight at the bucket/CDN and this route is not used.
 */
export async function GET(_request: Request, { params }: RouteContext<"/media/[...key]">) {
  const { key } = await params;
  let file;
  try {
    file = await storage().get(key.join("/"));
  } catch {
    return new Response("Bad request", { status: 400 });
  }
  if (!file) return new Response("Not found", { status: 404 });

  return new Response(new Uint8Array(file.body), {
    headers: {
      "Content-Type": file.contentType,
      // Keys are content-addressed per upload, so they can be cached forever.
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

// Reads a file from the private `owners-private` Storage bucket WITHOUT the storage CDN cache.
// `storage.download()` was serving copies up to ~15 minutes old after an upsert (seen 10 Dec 2026), so
// owners saw yesterday's owners/retentions. A fresh signed URL with a cache-busting query avoids that.
// Returns a Blob-like { text() } or null, so callers that used `download()` change one line.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function privateFile(sb: any, name: string): Promise<{ text: () => Promise<string> } | null> {
  if (!sb.storage) return null; // the local fixture client has no Storage
  const { data } = await sb.storage.from("owners-private").createSignedUrl(name, 60);
  if (!data?.signedUrl) return null;
  const r = await fetch(`${data.signedUrl}&cb=${Date.now()}`, { cache: "no-store" });
  if (!r.ok) return null;
  const body = await r.text();
  return { text: async () => body };
}

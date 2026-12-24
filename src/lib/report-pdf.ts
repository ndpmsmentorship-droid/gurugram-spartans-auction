import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

// A PDF from owners-private sent from our own address, so the page and anything shared from it show
// cricvideos.in, never a Supabase storage link (Nikhil, 25 Dec 2026). Callers check who is signed in first.
export async function pdf(file: string, name: string, missing: string): Promise<Response> {
  const { data } = await createAdminClient().storage.from("owners-private").createSignedUrl(file, 60);
  const r = data?.signedUrl ? await fetch(`${data.signedUrl}&cb=${Date.now()}`, { cache: "no-store" }) : null;
  if (!r?.ok) return new Response(missing, { status: 404 });
  return new Response(await r.arrayBuffer(), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="${name.replace(/[^\w .()-]/g, "")}"; filename*=UTF-8''${encodeURIComponent(name)}`,
      "cache-control": "private, no-store",
    },
  });
}

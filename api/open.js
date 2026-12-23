// Public: is Tari taking orders right now? Used by www.taristable.com to show "Sold out".
// Cached for 30 seconds so busy times don't use up the storage plan.
import { loadState } from "../lib/store.js";

export async function GET() {
  let soldOut = false;
  try { soldOut = (await loadState()).soldOut; } catch (err) { console.error("open check failed", err); }
  return new Response(JSON.stringify({ ok: true, soldOut }), {
    headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=0, s-maxage=30, stale-while-revalidate=30" }
  });
}

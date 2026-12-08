// Called by the order button on www.taristable.com: checks the order is complete, then saves it.
import { saveOrder, json } from "../lib/store.js";
import { cleanOrder } from "../lib/clean.js";

export async function POST(request) {
  const text = await request.text();
  if (text.length > 20000) return json({ ok: false, error: "Order is too large" }, 413);
  let b;
  try { b = JSON.parse(text); } catch { return json({ ok: false, error: "Bad order" }, 400); }

  const { order, error } = cleanOrder(b);
  if (error) return json({ ok: false, error }, 400);

  try {
    const saved = await saveOrder(order);
    return json({ ok: true, id: saved });
  } catch (err) {
    console.error("save order failed", err);
    return json({ ok: false, error: "Could not save" }, 500);
  }
}

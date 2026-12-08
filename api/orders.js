// Tari's private orders list (used by www.taristable.com/orders). Needs the username and password.
import { loadAll, saveOrder, setStatus, deleteOrder, isTari, json } from "../lib/store.js";
import { cleanOrder } from "../lib/clean.js";

const wait = (ms) => new Promise(r => setTimeout(r, ms));

export async function GET(request) {
  if (!isTari(request)) { await wait(800); return json({ ok: false, error: "Wrong username or password" }, 401); }
  try {
    const orders = await loadAll();
    orders.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    return json({ ok: true, orders });
  } catch (err) {
    console.error("load orders failed", err);
    return json({ ok: false, error: "Could not load orders" }, 500);
  }
}

export async function POST(request) {
  if (!isTari(request)) { await wait(800); return json({ ok: false, error: "Wrong username or password" }, 401); }
  let b;
  try { b = await request.json(); } catch { return json({ ok: false, error: "Bad request" }, 400); }
  if (b.action === "add") {
    // An order Tari pasted in from WhatsApp (or took by phone)
    const { order, error } = cleanOrder(b.order, { makeId: true });
    if (error) return json({ ok: false, error }, 400);
    try {
      const id = await saveOrder(order);
      if (b.order && b.order.fromWhatsapp) await setStatus(id, "whatsapp", true);
      return json({ ok: true, id });
    } catch (err) {
      console.error("add order failed", err);
      return json({ ok: false, error: "Could not save" }, 500);
    }
  }
  const id = String(b.id || "");
  if (!/^[A-Z0-9-]{4,24}$/.test(id)) return json({ ok: false, error: "Bad order number" }, 400);
  try {
    if (b.action === "status" && ["whatsapp", "paid", "delivered"].includes(b.field)) {
      return json({ ok: true, status: await setStatus(id, b.field, b.value) });
    }
    if (b.action === "delete") {
      await deleteOrder(id);
      return json({ ok: true });
    }
    return json({ ok: false, error: "Unknown action" }, 400);
  } catch (err) {
    console.error("update order failed", err);
    return json({ ok: false, error: "Could not save" }, 500);
  }
}

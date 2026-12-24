// Tari's private orders list (used by www.taristable.com/orders). Needs the username and password.
import { loadOrders, loadState, setSoldOut, editOrder, saveRecipe, saveExpenses, saveOrder, setStatus, deleteOrder, isTari, json } from "../lib/store.js";
import { cleanOrder } from "../lib/clean.js";

const wait = (ms) => new Promise(r => setTimeout(r, ms));

export async function GET(request) {
  if (!isTari(request)) { await wait(800); return json({ ok: false, error: "Wrong username or password" }, 401); }
  try {
    // ?have=ID,ID…: orders the page already has (they never change), so only new ones are read
    const haveParam = new URL(request.url).searchParams.get("have") || "";
    const have = new Set(haveParam.split(",").filter(x => /^[A-Z0-9-]{4,24}$/.test(x)).slice(0, 5000));
    const [{ ids, orders }, state] = await Promise.all([loadOrders(have), loadState()]);
    return json({ ok: true, ids, orders, status: state.status, recipes: state.recipes, expenses: state.expenses, soldOut: state.soldOut, edits: state.edits });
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
  if (b.action === "soldout") {
    // The Sold out switch: true stops new orders on the site
    try { return json({ ok: true, soldOut: await setSoldOut(b.value === true) }); }
    catch (err) { console.error("sold out switch failed", err); return json({ ok: false, error: "Could not save" }, 500); }
  }
  if (b.action === "expenses") {
    // What Tari spent on one menu (store + amount), for the Profit tab
    const menu = typeof b.menu === "string" ? b.menu.trim().slice(0, 200) : "";
    if (!menu || !Array.isArray(b.items)) return json({ ok: false, error: "Bad request" }, 400);
    const items = b.items.slice(0, 200).map(x => ({
      id: String(x && x.id || "").replace(/[^a-z0-9]/gi, "").slice(0, 20),
      store: typeof (x && x.store) === "string" ? x.store.trim().slice(0, 80) : "",
      amount: Math.round(Number(x && x.amount) * 100) / 100,
      note: typeof (x && x.note) === "string" ? x.note.trim().slice(0, 200) : ""
    })).filter(x => x.id && x.store && x.amount > 0 && x.amount < 100000);
    try { return json({ ok: true, expenses: await saveExpenses(menu, items) }); }
    catch (err) { console.error("save expenses failed", err); return json({ ok: false, error: "Could not save" }, 500); }
  }
  if (b.action === "recipe") {
    // Ingredients for one dish (one per line), used for the shopping list
    const name = typeof b.name === "string" ? b.name.trim().slice(0, 160) : "";
    const text = typeof b.text === "string" ? b.text.trim().slice(0, 4000) : "";
    if (!name) return json({ ok: false, error: "Which dish?" }, 400);
    try { return json({ ok: true, recipes: await saveRecipe(name, text) }); }
    catch (err) { console.error("save recipe failed", err); return json({ ok: false, error: "Could not save" }, 500); }
  }
  const id = String(b.id || "");
  if (!/^[A-Z0-9-]{4,24}$/.test(id)) return json({ ok: false, error: "Bad order number" }, 400);
  try {
    if (b.action === "status" && ["whatsapp", "paid", "delivered"].includes(b.field)) {
      return json({ ok: true, status: await setStatus(id, b.field, b.value) });
    }
    if (b.action === "edit") {
      // Tari changed what's in the order (customer texted a change)
      const items = (Array.isArray(b.items) ? b.items : []).slice(0, 60).map(it => ({
        name: typeof (it && it.name) === "string" ? it.name.trim().slice(0, 120) : "",
        cat: typeof (it && it.cat) === "string" ? it.cat.trim().slice(0, 20) : "",
        qty: Math.round(Number(it && it.qty)),
        unit: typeof (it && it.unit) === "string" ? it.unit.trim().slice(0, 10) : "",
        price: Number(it && it.price)
      })).filter(it => it.name && it.qty > 0 && it.qty <= 200 && it.price >= 0 && it.price <= 10000);
      if (!items.length) return json({ ok: false, error: "An order needs at least one dish. To cancel it, use Delete." }, 400);
      const saved = await editOrder(id, items);
      if (!saved) return json({ ok: false, error: "Order not found" }, 404);
      return json({ ok: true, edit: saved });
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

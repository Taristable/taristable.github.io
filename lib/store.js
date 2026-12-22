// Orders are saved in Tari's private Vercel Blob store ("taris-table-orders").
//   orders/<CODE>.json  the order as the customer sent it (never changed)
//   status/<CODE>.json  { whatsapp, paid, delivered } ticked on the /orders page
//   expenses.json       { "<menu · dates>": [{ id, store, amount, note }] } shopping receipts, for profit
//   recipes.json        { "<dish name>": "ingredients, one per line" } for the shopping list
import { put, list, get, del } from "@vercel/blob";
import { createHash, timingSafeEqual } from "node:crypto";

const opts = { access: "private", contentType: "application/json" };

export async function saveOrder(order) {
  try {
    await put(`orders/${order.id}.json`, JSON.stringify(order), { ...opts, allowOverwrite: false });
    return order.id;
  } catch {
    // The same order number already exists (very rare): keep both
    const id = `${order.id}-${Date.now().toString(36).toUpperCase()}`;
    await put(`orders/${id}.json`, JSON.stringify({ ...order, id }), { ...opts, allowOverwrite: false });
    return id;
  }
}

async function readJson(pathname) {
  const r = await get(pathname, { access: "private", useCache: false });
  if (!r || !r.stream) return null;
  return JSON.parse(await new Response(r.stream).text());
}

async function listAll(prefix) {
  const out = [];
  let cursor;
  do {
    const page = await list({ prefix, cursor, limit: 1000 });
    out.push(...page.blobs);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return out;
}

const codeOf = (pathname) => pathname.replace(/^(orders|status)\//, "").replace(/\.json$/, "");

export async function loadAll() {
  const [orderBlobs, statusBlobs] = await Promise.all([listAll("orders/"), listAll("status/")]);
  const [orders, statuses] = await Promise.all([
    Promise.all(orderBlobs.map(b => readJson(b.pathname).catch(() => null))),
    Promise.all(statusBlobs.map(b => readJson(b.pathname).then(s => [codeOf(b.pathname), s]).catch(() => null)))
  ]);
  const status = Object.fromEntries(statuses.filter(Boolean));
  return orders.filter(Boolean).map(o => ({ ...o, status: status[o.id] || {} }));
}

export async function setStatus(id, field, value) {
  let s = {};
  try { s = (await readJson(`status/${id}.json`)) || {}; } catch {}
  s[field] = !!value;
  await put(`status/${id}.json`, JSON.stringify(s), { ...opts, allowOverwrite: true });
  return s;
}

export async function deleteOrder(id) {
  await del([`orders/${id}.json`, `status/${id}.json`]).catch(() => del(`orders/${id}.json`));
}

export async function loadRecipes() {
  try { return (await readJson("recipes.json")) || {}; } catch { return {}; }
}

export async function saveRecipe(name, text) {
  const all = await loadRecipes();
  if (text) all[name] = text; else delete all[name];
  await put("recipes.json", JSON.stringify(all), { ...opts, allowOverwrite: true });
  return all;
}

export async function loadExpenses() {
  try { return (await readJson("expenses.json")) || {}; } catch { return {}; }
}

export async function saveExpenses(menu, items) {
  const all = await loadExpenses();
  if (items.length) all[menu] = items; else delete all[menu];
  await put("expenses.json", JSON.stringify(all), { ...opts, allowOverwrite: true });
  return all;
}

// Login check for the /orders page. Username ignores capitals; password ignores capitals and spaces.
const norm = (s, isPass) => {
  s = String(s || "").trim().toUpperCase();
  return isPass ? s.replace(/\s+/g, "") : s;
};
const same = (a, b) => timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

export function isTari(request) {
  const user = process.env.ORDERS_USER, pass = process.env.ORDERS_PASS;
  if (!user || !pass) return false;
  const h = request.headers.get("authorization") || "";
  if (!h.startsWith("Basic ")) return false;
  let decoded = "";
  try { decoded = Buffer.from(h.slice(6), "base64").toString("utf8"); } catch { return false; }
  const i = decoded.indexOf(":");
  if (i < 0) return false;
  const okUser = same(norm(decoded.slice(0, i)), norm(user));
  const okPass = same(norm(decoded.slice(i + 1), true), norm(pass, true));
  return okUser && okPass;
}

export const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

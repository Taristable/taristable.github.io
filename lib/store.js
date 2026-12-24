// Orders are saved in Tari's private Vercel Blob store ("taris-table-orders").
//   orders/<CODE>.json  the order as the customer sent it (never changed)
//   state.json          everything Tari changes on the /orders page, in one file:
//                       { status: { CODE: { whatsapp, paid, delivered } }, recipes: { dish: text }, expenses: { "menu · dates": [...] },
//                         soldOut: true/false (the Sold out switch on the orders page),
//                         edits: { CODE: { items, subtotal, total, editedAt } } (Tari's changes to an order; the original stays as sent) }
// Few files on purpose: the free plan allows a limited number of storage operations a month.
// (Older copies used status/<CODE>.json, recipes.json and expenses.json; they're moved into state.json the first time.)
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

// null if the file doesn't exist; throws on any other problem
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

export async function loadState() {
  const s = await readJson("state.json");
  if (s) return { status: s.status || {}, recipes: s.recipes || {}, expenses: s.expenses || {}, soldOut: s.soldOut === true, edits: s.edits || {} };
  // First time: gather the older separate files into state.json
  const statusBlobs = await listAll("status/");
  const pairs = await Promise.all(statusBlobs.map(b => readJson(b.pathname).then(v => [codeOf(b.pathname), v])));
  const state = {
    status: Object.fromEntries(pairs.filter(([, v]) => v)),
    recipes: (await readJson("recipes.json")) || {},
    expenses: (await readJson("expenses.json")) || {}
  };
  await put("state.json", JSON.stringify(state), { ...opts, allowOverwrite: true });
  return state;
}

// One change at a time (the page also sends them one by one)
let chain = Promise.resolve();
function updateState(change) {
  const run = chain.then(async () => {
    const state = await loadState();
    const result = change(state);
    await put("state.json", JSON.stringify(state), { ...opts, allowOverwrite: true });
    return result;
  });
  chain = run.catch(() => {});
  return run;
}

// All order numbers, plus the full orders the page doesn't have yet (orders never change, so the page keeps them)
export async function loadOrders(have = new Set()) {
  const blobs = await listAll("orders/");
  const ids = blobs.map(b => codeOf(b.pathname));
  const fresh = await Promise.all(blobs.filter(b => !have.has(codeOf(b.pathname))).map(b => readJson(b.pathname).catch(() => null)));
  return { ids, orders: fresh.filter(Boolean) };
}

export const setStatus = (id, field, value) => updateState(s => {
  s.status[id] = { ...(s.status[id] || {}), [field]: !!value };
  return s.status[id];
});

export const saveRecipe = (name, text) => updateState(s => {
  if (text) s.recipes[name] = text; else delete s.recipes[name];
  return s.recipes;
});

export const saveExpenses = (menu, items) => updateState(s => {
  if (items.length) s.expenses[menu] = items; else delete s.expenses[menu];
  return s.expenses;
});

export const setSoldOut = (value) => updateState(s => { s.soldOut = !!value; return s.soldOut; });

export async function editOrder(id, items) {
  const order = await readJson(`orders/${id}.json`);
  if (!order) return null;
  const subtotal = items.reduce((t, it) => t + it.price * it.qty, 0);
  const delivery = Number(order.delivery) || 0;
  const edit = { items, subtotal, total: subtotal + delivery, editedAt: new Date().toISOString() };
  return updateState(s => { s.edits[id] = edit; return edit; });
}

export async function deleteOrder(id) {
  await del(`orders/${id}.json`);
  await updateState(s => { delete s.status[id]; delete s.edits[id]; });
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

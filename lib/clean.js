// Checks an order is complete and keeps only the fields we expect.
import { randomInt } from "node:crypto";

const DELIVERY_FEE = 10;
const str = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export function newCode() {
  const abc = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let c = "";
  for (let i = 0; i < 5; i++) c += abc[randomInt(abc.length)];
  return c;
}

// Returns { order } or { error }
export function cleanOrder(b, { makeId = false } = {}) {
  if (!b || typeof b !== "object") return { error: "Bad order" };
  let id = str(b.id, 8).toUpperCase();
  if (!id && makeId) id = newCode();
  const name = str(b.name, 80), phone = str(b.phone, 30), address = str(b.address, 400);
  const problems = [];
  if (!/^[A-Z0-9]{4,8}$/.test(id)) problems.push("order number");
  if (!name) problems.push("name");
  if (phone.replace(/\D/g, "").length < 7) problems.push("phone");
  if (!address) problems.push("address");

  const items = (Array.isArray(b.items) ? b.items : []).slice(0, 60).map(it => ({
    name: str(it && it.name, 120),
    cat: str(it && it.cat, 20),
    qty: Math.round(Number(it && it.qty)),
    unit: str(it && it.unit, 10),
    price: Number(it && it.price)
  })).filter(it => it.name && it.qty > 0 && it.qty <= 200 && it.price >= 0 && it.price <= 10000);
  if (!items.length) problems.push("dishes");
  if (problems.length) return { error: `Missing: ${problems.join(", ")}` };

  const subtotal = items.reduce((s, it) => s + it.price * it.qty, 0);
  return {
    order: {
      id,
      createdAt: new Date().toISOString(),
      menu: str(b.menu, 100) || "Shabbos",
      dates: str(b.dates, 100),
      deliveryDay: str(b.deliveryDay, 60),
      name, phone, address,
      glutenFree: b.glutenFree === true,
      allergies: str(b.allergies, 300),
      items,
      subtotal,
      delivery: DELIVERY_FEE,
      total: subtotal + DELIVERY_FEE
    }
  };
}

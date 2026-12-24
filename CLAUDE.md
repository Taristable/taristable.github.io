# Tari's Table

Order site for Tari's Table: pick dishes, then send the order on WhatsApp.
Repo: Taristable/taristable.github.io (moved from frygarfinkel/Tari-s-Table and renamed; old URLs still redirect).
Hosted on Vercel (project `taristable.github.io`), which deploys `main` automatically.
Live site: https://www.taristable.com (taristable.com redirects there). The old https://taristable.github.io
still works through GitHub Pages, but give customers www.taristable.com.

## The design is finished: don't redesign
The owner has already approved the look, layout, colors and checkout, and every feature of the
orders page. A menu update means editing `menu.json` only: never touch `index.html`, `orders.html`,
`api/`, `lib/` or `vercel.json` for a menu change. Change those only when the owner asks for a change
to how the site or the orders page looks or works, and then change only that one thing. Keep everything else as it is.

Known-good version: commit `6c1108d` (Dec 24, 2026: everything working, checked live). If something breaks,
compare with that tag, or roll back the live site in Vercel (Deployments → an older one → Instant Rollback).

Things the owner already decided (don't bring them back):
- Shabbos menu only for now (weekday option removed; it's in git history if they want it back).
- No delivery info on the top banner. The delivery day and the $10 fee show only at checkout.
- No allergy notice on the page. The checkout keeps its "Any allergies?" switch and a gluten-free switch.
- Orders go to WhatsApp 17738441461 (`TARI_PHONE` in index.html). Delivery is $10 (`DELIVERY_FEE`).
- Customers pay by Zelle to tariporush@gmail.com (`ZELLE` in index.html): shown at checkout, in the WhatsApp
  message, and on the thank-you screen with the amount due (no memo needed).

## Orders list (private)
- When a customer taps "Send order on WhatsApp", `index.html` also POSTs the order to `/api/order`
  (Vercel function, `api/order.js`). It checks name, phone, address and dishes, then saves it in the
  private Vercel Blob store `taris-table-orders` (`lib/store.js`). Each order has a short number (#ABC12)
  that is also in the WhatsApp message.
- Tari sees everything at https://www.taristable.com/orders (`orders.html` + `api/orders.js`): what to make,
  every order, and Paid / Delivered / WhatsApp checkboxes. The login is in Vercel env vars
  `ORDERS_USER` / `ORDERS_PASS`. Never put the password in this repo (it's public).
- The orders page has a "Shopping list" tab: Tari writes each dish's ingredients for one tray / one lb
  (keyed by dish name), and it multiplies them by what was ordered.
- A "Profit" tab: Tari adds each store and what she paid for a menu (keyed by "menu · dates"); it shows orders
  total, spent, profit and margin.
- Storage layout: `orders/<CODE>.json` (one per order, never changed) and `state.json` (everything Tari edits:
  status ticks, recipes, expenses, sold out, and order edits). "✎ Edit order" on a card lets Tari change
  quantities, remove dishes or add dishes from the current menu; the change is saved in `state.json` `edits`
  (the original order file stays as the customer sent it, and the card shows "Edited · was $X"). Keep storage calls few: the Vercel Hobby plan has a monthly limit on Blob
  operations, and if it runs out new orders stop saving. The page only asks for orders it doesn't have yet and
  refreshes every 5 minutes, not every minute.
- "Sold out" switch at the top of the orders page (`soldOut` in state.json; public check `/api/open`, cached 30s).
  When on, the site shows a Sold out note, no Add buttons, and won't send. An order that still slips in is saved
  with `afterSoldOut: true` and flagged on the orders page. `"soldOut": true` in menu.json also works.
- Unpaid orders have a "Send payment reminder" button: opens WhatsApp to the customer with their total and the
  Zelle email (`ZELLE` in orders.html, same as index.html). "Sent" is remembered only on that device.
- Orders only save on www.taristable.com (Vercel), not on the old github.io copy.

## Updating the menu (menu.json)
- `title`, `dates`, `deliveryDay`: the banner and checkout text.
- optional `"style": "curated"`: one "Chef's selection" list (mains first) instead of side/main headings,
  with `note` as a short italic line under it; dips go in their own "Dips of the week" section below. Leave `style` out for the old sections layout.
- `dishes`: one dish per line, grouped by section. Order in the file = order on the site.
  - `name`, `cat` (`side`, `main`, `salad`, `dip`, `appetizer`), `price`, `available`
  - optional `size` ("9x13", "12 pieces"), `desc` (small line under the name)
  - optional `unit: "lb"`: priced per pound; the quantity is pounds
  - optional `options: ["A", "B"]`: one card with buttons to choose A or B (e.g. Sticky Smoky Chicken: Pargiyot or Chicken Breast)
  - `"price": null` shows "Price coming soon"; `"available": false` hides a dish
- Section order is `CATS` in index.html (sides, mains, salad, dips). A new `cat` needs a line there.

## Publishing
Every change should show on the live link. Commit, push to `main` (fast-forward from the working
branch), and also push the working branch. Pull `main` first: other sessions may have changed it.
Then tell the owner it's live and keep the reply short. They prefer short, simple answers.

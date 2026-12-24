---
name: new-menu
description: Start a new weekly or holiday menu for Tari's Table from a list the owner pastes (dishes, prices, dates), keeping the site's design exactly as it is. Use when the owner says /new-menu, "new menu", "next week's menu", or sends a whole new list of dishes.
---

# New menu

The owner pastes a new menu (often casual, e.g. "Ribs 9x13 $200, wontons 20 pc $65"). Replace the
dishes in `menu.json` with it. Do not change `index.html` or the design.

## Steps
1. Pull `main` first (`git fetch origin main` and fast-forward); other chats may have changed it.
2. If the owner sent nothing after `/new-menu`, ask in one short line for the dishes, prices and dates. Nothing else.
3. Rewrite `menu.json`:
   - `title` (e.g. "Shabbos Parshas Vayeshev" or "Shabbos"), `dates` (e.g. "Friday, Dec 18 – Shabbos, Dec 19"),
     `deliveryDay` (the Friday, e.g. "Friday, Dec 18"). If they give no title, use "Shabbos".
   - Keep `"style": "curated"` and the `note` line from the current menu.json (the "Chef's selection" look,
     with dips in their own "Dips of the week" section) unless the owner asks for the old sections layout.
   - One dish per line, grouped by section in this order: sides, mains, salad, dips (blank line between groups).
   - Fields: `name`, `cat` (`side`/`main`/`salad`/`dip`/`appetizer`), `price`, `available: true`;
     `size` for things like "9x13" or "12 pieces"; `unit: "lb"` for per-pound prices;
     `options: ["A", "B"]` when one dish comes in a choice (e.g. Pargiyot or Chicken Breast);
     `"price": null` when the price isn't known yet ("Price coming soon").
   - Fix spelling of dish names politely (e.g. "gnochi" to "Gnocchi") and use Title Case.
   - If they don't say which section a dish is in, choose the obvious one (salads to salad, kugels and small bites to sides).
4. Check `python3 -m json.tool menu.json` passes.
5. Commit ("New menu: <title> <dates>"), push to `main`, push the working branch too.
6. Reply in a few short lines: the title and dates, the dishes by section with prices, anything you
   guessed or anything still missing (like a price), and the live link https://www.taristable.com.
   If the "Sold out" switch may still be on from last week, remind them to tap "Open orders again"
   at https://www.taristable.com/orders.

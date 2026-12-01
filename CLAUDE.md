# Tari's Table

Order site for Tari's Table, published with GitHub Pages from the `main` branch (root folder).
Live site: https://taristable.github.io/Tari-s-Table/

## Publishing
- The owner wants every menu or site change to show on the live link. After committing a change,
  also push it to `main` (fast-forward from the working branch), then confirm the GitHub Pages
  deploy for that commit succeeded.

## Where things are
- `menu.json`: menu title, dates, delivery day, and dishes (name, `cat`, size, price, available).
  A dish with `"price": null` shows "Price coming soon".
- `index.html`: the whole site. `CATS` sets the section order (currently sides, mains, salad, dips),
  and each dish's `cat` in menu.json must match one of them. Keep dishes in menu.json in the same
  order so the cart and WhatsApp order message list them that way too.

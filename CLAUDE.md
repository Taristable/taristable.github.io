# Tari's Table

Order site for Tari's Table: pick dishes, then send the order on WhatsApp.
Repo: Taristable/taristable.github.io (moved from frygarfinkel/Tari-s-Table and renamed; old URLs still redirect).
Hosted on Vercel (project `taristable.github.io`), which deploys `main` automatically.
Live site: https://www.taristable.com (taristable.com redirects there). The old https://taristable.github.io
still works through GitHub Pages, but give customers www.taristable.com.

## The design is finished: don't redesign
The owner has already approved the look, layout, colors and checkout. A menu update means
editing `menu.json` only. Don't touch `index.html` unless the owner asks for a change to how
the site looks or works, and then change only that one thing. Keep everything else as it is.

Things the owner already decided (don't bring them back):
- Shabbos menu only for now (weekday option removed; it's in git history if they want it back).
- No delivery info on the top banner. The delivery day and the $10 fee show only at checkout.
- No allergy notice on the page. The checkout keeps its "Any allergies?" switch and a gluten-free switch.
- Orders go to WhatsApp 17738441461 (`TARI_PHONE` in index.html). Delivery is $10 (`DELIVERY_FEE`).

## Updating the menu (menu.json)
- `title`, `dates`, `deliveryDay`: the banner and checkout text.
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

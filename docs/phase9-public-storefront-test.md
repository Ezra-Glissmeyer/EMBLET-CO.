# Phase 9 test script: public storefront (no login)

## 0. One-time setup
1. Pushing this change to `main` makes the **Database** GitHub Action re-run `02 → 03 → 05` on Supabase. It keeps all data. In **GitHub → Actions → Database**, wait for the green check.
   - **Or by hand:** in the Supabase SQL Editor, paste all of `sql/05_public_storefront.sql` and click **Run**. Running it twice is fine.
   - **Always run 05 after 03:** `03_rls.sql` removes anonymous access from every function.
2. Check in the SQL Editor:
   ```sql
   select p.proname, has_function_privilege('anon', p.oid, 'execute') anon_can_run
     from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in ('fn_public_catalog','fn_public_store_info','place_guest_pickup_order','fn_public_order_status','fn_dashboard_kpis','post_sale');
   -- the four fn_public_* / place_guest_* rows → true;  fn_dashboard_kpis and post_sale → false
   select has_table_privilege('anon','items','select') items, has_table_privilege('anon','customers','select') customers,
          has_table_privilege('anon','sales_orders','select') sales_orders, has_table_privilege('anon','v_catalog','select') v_catalog;
   -- all four → false
   ```
3. GitHub Pages updates about a minute after the push. Hard-refresh the browser with **Ctrl+Shift+R** (Windows) or **Cmd+Shift+R** (Mac).

## (a) Browse with no login
1. Open a **private / incognito** window and go to the site root: `https://<user>.github.io/<repo>/`. **Expect:**
   - the storefront appears immediately, with no login screen;
   - a dark green header with the logo, **Shop · Gift Sets · Visit Us · Track an Order**, and a tan **Sign in** button;
   - a hero banner, then the product grid with **26 products**;
   - a footer with hours, pickup locations and a small **Staff login** link.
2. Each card shows availability, e.g. "35 at Warehouse · 128 at Storefront". Compare one item with the database:
   ```sql
   select location_code, qty from inventory_balances where item_id = (select id from items where sku = 'CND-EZRA') and location_code in ('STR','WHS');
   ```
   **Expect:** the same numbers. There's no Workshop or QA Hold count and no costs.
3. **Gift Sets**: 4 kits are shown and the link is highlighted. The category and scent-family filters work.
4. **Live refresh without Realtime.** Leave the incognito window on the Shop. In another window, a cashier sells 1 Ezra's Embers at the Storefront. Click back into the incognito window (refocusing the tab triggers a refresh), or wait up to 30 seconds. **Expect:** the Storefront count drops by 1.
5. **Phone check.** Press F12, turn on the device toolbar and choose an iPhone. **Expect:** no sideways scrolling, and the ☰ button opens the menu.

## (b) Guest checkout → staff see it immediately → MRP changes
1. **Staff window** (normal window): sign in as `manager@emblet.test`, open **Sales Orders**, and note the **pickup queue** count and the sidebar badge.
2. **Note MRP first.** Open **MRP**, click **Run MRP**, and write down **Cozy Cabin Kit → Gross requirements, week 1**.
3. **Incognito window:**
   1. Add **2 × Ezra's Embers** and **1 × Oatmeal Hearth**, then click **🛍️ Pickup bag (3)**. **Expect:** "Check out as a guest" with name, email, phone (optional), pickup location, date and notes, and an estimated total of **$56.50**.
   2. Fill in Name `Riley Guest`, Email `riley@example.com`, Phone `801-555-0199`, Storefront, tomorrow (not a Sunday), and click **Place pickup order**. **Expect:**
      - a ✓ confirmation page: "Order number **SO-…**";
      - the pickup location and date;
      - the line items with a **$56.50** total (before tax);
      - a **Track this order** button.
   3. **Rule checks** (place a new order each time):
      - a **Sunday** at the Storefront → "Storefront – Provo is closed on Sundays";
      - an email like `riley@` → "Please enter a valid email address";
      - a date more than 60 days out → refused.
4. **Staff window, no refresh.** Within about a second, **expect:**
   - a blue pop-up: "🛍️ New pickup order SO-…";
   - the order in **Open orders / pickup queue** with a tan **Guest** tag;
   - the sidebar badge up by 1;
   - the order in the Dashboard's open-orders queue.

   Open the order. **Expect:** "**Guest checkout** · Contact: riley@example.com · 801-555-0199", and the notes line "Guest checkout: Riley Guest · …".
   ```sql
   select o.so_no, o.channel, o.status, o.location_code, o.created_by, c.name, c.email, c.phone, c.customer_type, c.user_id
     from sales_orders o join customers c on c.id = o.customer_id order by o.id desc limit 1;
   -- SO-… | ONLINE_PICKUP | ORDER_PLACED | STR | NULL | Riley Guest | riley@example.com | 801-555-0199 | retail | NULL
   select i.name, l.qty_ordered, l.unit_price from so_lines l join items i on i.id = l.item_id where l.so_id = (select max(id) from sales_orders);
   -- Ezra's Embers 2 × 24.00, Oatmeal Hearth 1 × 8.50  (always retail prices)
   ```
5. **Stock does not drop when the order is placed.** The Storefront count for Ezra's Embers is unchanged; it drops only when staff click **Fulfill** at pickup.
6. **MRP.** Place a second guest order, for **10 Cozy Cabin Kits**. Then click **Run MRP** again. **Expect:**
   - Cozy Cabin Kit's week-1 gross requirement rises by **10**;
   - Cabin Cocoa, which goes inside the kit, rises by 10 too;
   - **Pegging** shows the new SO with the guest's name.

   (Our local test: kit gross 22 → 32, Cabin Cocoa 204 → 214.)
7. ⚠ **Available-to-promise.** The shop's availability is **on hand**, the same as before this change. Open orders don't reduce it until they're fulfilled. The guest's demand shows up in MRP, in the backorder check (Sales Orders → Backorders, when stock is short) and in the pickup queue. If you want a true "available to promise" number (on hand − open orders), that's a small change to `fn_public_catalog`.
8. **Abuse limits:**
   - **Honeypot.** Press F12 → Console:
     ```js
     const { sb } = await import('./js/lib/db.js');
     await sb.rpc('place_guest_pickup_order', { p_name: 'Bot', p_email: 'bot@example.com', p_phone: null, p_location: 'STR', p_requested_date: new Date(Date.now() + 2 * 864e5).toISOString().slice(0, 10), p_lines: [{ item_id: 47, qty: 1 }], p_notes: null, p_website: 'http://spam.example' })
     ```
     **Expect:** `{status: "received", so_no: null, …}`, and **no** new order or customer for bot@example.com.
   - **Five-order limit.** Place 5 pickup orders with one email. **Expect:** the 6th is refused with "This email already has 5 open pickup orders…".
   - **Price tampering.** Calling it from the console with `unit_price: 0.01` in a line still stores **24.00**.
   - **Wholesale email.** Check out as a guest with a wholesale account's email, e.g. `orders@redcliffsgift.example`. **Expect:** retail prices, and a separate **retail** customer record; never wholesale terms.

## (c) Track an Order
1. On the confirmation page click **Track this order**. The order number is pre-filled. Enter `riley@example.com` and click **Find my order**. **Expect:** "Order placed — we're getting it ready", the pickup location and date, and both lines with quantities and prices.
2. Enter `someone@else.com` → **"Order not found. Check the order number and the email you used."** No details are shown.
3. Use a real order number that belongs to someone else, with your own email → the same "Order not found".
4. Staff fulfill the order, then track it again. **Expect:** **Picked up**.

## (d) An anonymous visitor can't read data
In the incognito window, while **not signed in**, open F12 → Console and paste:
```js
const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.57.4/+esm');
const { SUPABASE_URL, SUPABASE_ANON_KEY } = await import('./config.js');
const anon = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });
for (const t of ['items', 'customers', 'sales_orders', 'so_lines', 'inventory_balances', 'gl_entries', 'profiles', 'v_catalog']) {
  const { data, error } = await anon.from(t).select('*').limit(5);
  console.log(t.padEnd(20), error ? 'BLOCKED: ' + error.message : `${data.length} rows`);
}
console.log('staff report:', (await anon.rpc('fn_dashboard_kpis')).error?.message);
console.log('public catalogue columns:', Object.keys((await anon.rpc('fn_public_catalog')).data[0]).join(', '));
```
**Expect:**
- every table and view prints **BLOCKED: permission denied…** (or `0 rows`);
- the staff report is refused;
- the catalogue columns are only `id, sku, name, item_type, category, scent_family, scent_notes, description, price, color_hex, accent_hex, availability`. No cost, barcode or supplier, and the availability keys are only `STR` and `WHS`.

## (e) Logins still work exactly as before
1. Open `https://<user>.github.io/<repo>/#/dashboard` while signed out. **Expect:** the sign-in screen at `#/login?next=dashboard`. Sign in as **manager**. **Expect:** you land on the **Dashboard**.
2. Sign out. **Expect:** back at the staff sign-in (`#/login`).
3. Cashier → **Point of Sale**; production → **Production**; admin → **Dashboard** with Settings → Users & roles. Menus are unchanged; staff don't see Track an Order or Visit Us.
4. Click **Sign in** in the shop header and use `customer@emblet.test`. **Expect:**
   - the **customer layout** with the left menu: Shop Emblet, My Orders, Track an Order, Visit Us and About;
   - live availability;
   - a pickup order goes to **My Orders** as before (`created_by` = Hannah's user id).

   Sign out. **Expect:** back on the public shop.
5. `parkcity@emblet.test` (wholesale). **Expect:** Ezra's Embers **$13.20** with ~~$24.00~~ and the Net 30 note, as before.
6. Staff pages still update live: keep the Dashboard open while a guest orders and while a cashier sells.

---
**Clean up after testing:** re-run the **Database → reset** workflow, or cancel the test orders in Sales Orders.

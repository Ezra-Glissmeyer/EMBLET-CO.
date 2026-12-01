# Emblet Co. — Mini ERP / MRP

A working mini-ERP for **Emblet Co.**, a fictional Utah company that hand-pours candles and makes melt-and-pour soap, sells them in its Provo storefront and online for pickup, and wholesales to boutiques in Park City, St. George and Logan. Built for **GSCM 401 – Operations Management**.

**Stack:** static HTML + CSS + vanilla JavaScript (ES modules, no build step) on **GitHub Pages**, with **Supabase** (Postgres, Auth, Row Level Security, Realtime) as the back end. All business logic lives in Postgres functions.

---

## 1. Setup (about 10 minutes)

1. **Create a Supabase project** at <https://supabase.com> (the free tier is fine). Wait until it finishes provisioning.
2. **Run the SQL files in order** in *Supabase → SQL Editor → New query*. Paste each whole file and click **Run**:
   1. `sql/01_schema.sql`: tables (drops and rebuilds everything Emblet-related)
   2. `sql/02_functions.sql`: transaction RPCs, reports, ROP/EOQ, MRP, forecast
   3. `sql/03_rls.sql`: Row Level Security, grants, signup trigger, Realtime publication
   4. `sql/04_seed.sql`: demo users, master data and a **14-month simulated history** (takes ~30–90 s)
   5. `sql/05_public_storefront.sql`: the **public storefront** functions (browse, guest checkout, order tracking without logging in). It's re-runnable, changes no data, and can be run on its own. **Always run it after `03_rls.sql`**: 03 removes anonymous access from every function, so re-run 05 whenever you re-run 03.
   6. `sql/06_demo_customers.sql`: adds the Dr. Wright and Eli Hansen customer logins. It's re-runnable; run it after `04` (the seed removes all demo logins).

   The seed is **re-runnable**: run `04_seed.sql` again at any time (e.g. the morning of the demo) to reset all data. All dates are relative to *today*, so the data never goes stale. To rebuild from scratch, run all five again in order.
3. **Configure the front end.** In *Supabase → Project Settings → API*, copy the **Project URL** and the **anon public** key into `config.js`:
   ```js
   export const SUPABASE_URL = 'https://abcdefgh.supabase.co';
   export const SUPABASE_ANON_KEY = 'eyJhbGciOi...';
   ```
   The anon key is meant to be public, and RLS protects the data. **Never** put the `service_role` key in this repo.
4. **Publish to GitHub Pages.** Push this folder to a public GitHub repo, then go to *Settings → Pages → Build and deployment → Deploy from a branch → `main` / `(root)`*. After a minute the site is live at `https://<user>.github.io/<repo>/`.
5. (Optional) In *Supabase → Authentication → URL Configuration*, set the Site URL to your GitHub Pages URL.

### Presentation Hub (admin home page)

Signing in as **admin** opens the **Presentation Hub** (`#/present`; managers can open it too). It puts everything for a short demo on one page, all calculated live:
- **Inventory ordering rules:** the editable settings (ordering cost, holding %, service z, review period, usage window), the formulas, a worked example, and a table with daily use, σ, lead time, lead-time demand, safety stock, reorder point, EOQ, on hand / on order, status, order quantity and order-by date.
- **Supplier scorecard:** on-time %, actual vs quoted lead time, fill rate, amount owed, next due date, past-due invoices, score and Keep / Watch / Replace rating.
- **Sales history:** months of generated history and a monthly sales chart.
- **One-click links** to all 12 capabilities.

The admin can also open every manager screen: Reorder Review, Suppliers & Scorecard, Settings, Financials and so on.

### The public storefront (no login needed)

Opening the site (`https://<user>.github.io/<repo>/`, or `#/shop`) shows the Emblet Co. storefront right away, with no login screen:

- **Shop** and **Gift Sets:** filter by category and scent family. Live availability is shown at Storefront – Provo and Warehouse – Springville, and the page refreshes every 30 seconds and whenever the tab regains focus.
- **Guest checkout for in-store pickup:** name, email, phone, location, date and notes. The visitor gets a confirmation page with the order number. Guest orders are always priced retail and appear instantly in staff's *Sales Orders → pickup queue* and on the Dashboard, tagged **Guest**, with the email and phone shown on the order.
- **Track an Order** (`#/track`): order number + email shows that one order's status and lines.
- **Visit Us** (`#/visit`): locations, hours (edit them in `js/public/site.js`) and the return policy.
- **Sign in / Staff login** (`#/login`): customers get My Orders and wholesale pricing; staff land on their home page. Opening a staff page while signed out asks you to sign in, then takes you to that page.

Signed-out visitors use the anonymous key, which can call only four functions from `05_public_storefront.sql` and can't read any table or view directly. Customer login still works exactly as before.

### Keeping the database live and up to date (automatic)

Two things keep the live Supabase project current without anyone re-running SQL by hand:

1. **Code → database (GitHub Actions, `.github/workflows/database.yml`).** One-time setup: in *Supabase → Connect*, copy the **Session pooler** connection string, fill in your database password, and save it in *GitHub → Settings → Secrets and variables → Actions → New repository secret* as `SUPABASE_DB_URL`. Never commit it or paste it in chat.
   - Every push to `main` that changes `sql/02_functions.sql`, `sql/03_rls.sql` or `sql/05_public_storefront.sql` re-runs 02 → 03 → 05 → 06 automatically. That updates functions, reports, security, the public storefront and the extra demo customers, and **keeps all data**.
   - **Reset demo data:** *Actions → Database → Run workflow*, choose `reset`, and type `RESET`. This runs 01 → 06 and **wipes** everything, including test sales, then rebuilds the demo story for today. Use it the night before a demo, or after changing `01`/`04`.
2. **Data that never goes stale (nightly simulated business day).** `04_seed.sql` schedules a `pg_cron` job (`emblet-nightly-day`). After midnight Utah time it adds one realistic day of storefront sales, supplier deliveries, production runs, returns, wholesale orders and payments. It uses the same functions the app uses, so the ledger and GL stay consistent. Orders the team creates in the app join in on their dates: POs arrive, sales orders ship, production orders get issued and completed. Missed nights are caught up, up to 14 days.
   - *Settings → Live business simulation* shows the last day processed. It has an on/off switch (turn it **off** the week of a demo to freeze the story) and a **Catch up now** button.
   - If Settings says the job is *not scheduled*, enable **pg_cron** in *Supabase → Database → Extensions*, then reset (or re-run `04_seed.sql`).

> Running locally: any static server works, e.g. `python3 -m http.server 8000`, then open <http://localhost:8000>. Camera scanning needs HTTPS or `localhost`.

## 2. Demo logins

| Role | Email | Password | Lands on |
|---|---|---|---|
| Admin (everything + user roles) | `admin@emblet.test` | `EmbletAdmin!1` | **Presentation Hub** |
| Manager | `manager@emblet.test` | `EmbletManager!1` | Dashboard |
| Cashier | `cashier@emblet.test` | `EmbletCashier!1` | Point of Sale |
| Production | `production@emblet.test` | `EmbletProduction!1` | Production |
| Customer (Hannah Whitaker) | `customer@emblet.test` | `EmbletCustomer!1` | Shop |
| Customer (Mia Fonoti) | `mia@emblet.test` | `EmbletCustomer!1` | Shop |
| Wholesale customer (Main Street Mercantile) | `parkcity@emblet.test` | `EmbletWholesale!1` | Shop (orders are priced at wholesale) |
| Customer (Dr. Wright) | `drwright@emblet.test` | `EmbletCustomer!1` | Shop |
| Customer (Eli Hansen) | `eli.hansen@emblet.test` | `EmbletCustomer!1` | Shop |

Sign in at `#/login`: use the **Sign in** button in the shop header or the **Staff login** link in its footer. Guests don't need an account.

Each navigation menu shows only that role's pages, and the **database** enforces the same rules through RLS and role checks in every RPC. Hidden buttons are not the only protection.

## 3. What's in the box

| Module | Where | Highlights |
|---|---|---|
| Point of Sale | `#/pos` | Scan (USB / phone / webcam) or tap; qty edit; line & order discounts (% or $); tax from settings; stock check with "check other locations → transfer here"; printable receipt with a barcode |
| Inventory | `#/inventory` | Item × location grid with filters; transfers; adjustments with reason codes (posted to the GL); blind cycle counts; full item ledger |
| Barcode labels | `#/labels` | Code 128, Avery 5160-style sheets (30/page) |
| Sales orders | `#/orders` | Wholesale, phone and website pickups; partial fulfilment; backorders with an estimated available date; live pickup queue |
| Returns & exchanges | `#/returns` | Scan the receipt; reason codes; restock / QA Hold / scrap; exchanges with the price difference; QA Hold inspection |
| Production | `#/production` | Create → Issue (blocks and lists short components) → Complete (good / scrap / reason / actual times); report with FPY, scrap by reason, throughput, cycle time, on-time %, cost variance |
| Purchasing | `#/purchasing` | POs with printable "sent" view; scan-to-receive (full or partial, days early/late); A/P invoices with terms, due dates, 2/10 discount |
| Suppliers | `#/suppliers` | CRUD + scorecard (on-time, lead time actual vs quoted, fill rate, payments, Keep / Watch / Replace) |
| Reorder review | `#/reorder` | Live ROP, safety stock, EOQ per item, with "show math"; one-click POs grouped by supplier or production orders |
| MRP | `#/mrp` | 4–8 week time-phased grid, recursive BOM explosion, lot-for-lot or EOQ, pegging, convert planned orders |
| ❄ Holiday Readiness Planner | `#/planner` | **Wow feature.** Forecast = last year's same weeks × growth trend; a what-if slider re-runs MRP and shows which materials run out and when |
| Financials | `#/financials` | P&L for any date range, inventory valuation (sub-ledger vs GL), turnover and days on hand, journal |
| Reports | `#/reports` | Sales by day/week/month, location and channel; top sellers; slow movers; low stock; supplier lead times; returns by reason and product; profit by scent family |
| Customer portal | `#/shop`, `#/myorders` | Branded storefront with product mock-ups, availability by location, pickup ordering, live order status |
| About | `#/about` | AI tools, platform, libraries, data model, formulas |

## 4. Architecture rules (how to explain it)

- **Every number is computed** from stored data by SQL views and functions (`fn_pnl`, `fn_reorder_metrics`, `fn_turnover`, `v_supplier_scorecard`…). Nothing is hard-coded.
- **Every transaction is one atomic Postgres function:** `post_sale`, `process_return`, `process_exchange`, `transfer_inventory`, `adjust_inventory`, `cycle_count`, `create_sales_order`, `fulfill_sales_order`, `create_purchase_order`, `receive_purchase_order`, `record_supplier_payment`, `issue_production_order`, `complete_production_order`, `run_mrp`. It either fully posts or fully fails, even with several users at once.
- **`inventory_transactions` is the single source of truth.** `inventory_balances` is maintained from it by a trigger, can never go negative, and `v_ledger_reconciliation` proves the two match.
- **Double-entry GL** (`gl_entries`). Every journal is checked to balance before it commits. Accounts: Cash, A/R, Inventory–RM, Inventory–FG, WIP, A/P, Sales Tax Payable, Sales Revenue, Sales Discounts, Sales Returns & Allowances, COGS, Scrap/Write-off, Inventory Adjustment, operating expenses, Purchase Discounts.
- **Weighted-average cost** is updated on every receipt and every production completion. Finished-good cost = actual components issued ÷ good units, so scrap raises unit cost. Returns come back at the original cost.
- **History was generated by simulation through the same functions**, so COGS, turnover, EOQ and ROP all agree with the ledger.
- **Realtime:** the app subscribes to inventory, sales, orders, POs, production, returns and invoices. A sale on one screen updates other screens within about a second.

## 5. The story in the data (good demo moments)

- **Cabin Cocoa fragrance oil (FO-COCOA)** is nearly out: a jug went cloudy (see its ledger: `EXPIRED_FRAGRANCE`), right before the holiday rush. On top of that, the latest Cabin Cocoa pour is in **QA Hold** (wet spots), and MRP doesn't count QA Hold. The holiday orders therefore need a new pour, and MRP shows FO-COCOA with a **past-due** release date. The Planner flags it too.
- **Large Gift Box (BOX-LG)** (a shelf collapsed) and **8 oz wicks (WCK-08)** (a box got wet) are below ROP. Issuing the planned Mallow Mal production order is **blocked with a list of short components**.
- **Suppliers:** Bonneville Wax = Keep (always on time, complete); Sage & Ember Fragrance = Watch (often late); Great Basin Glass & Tin = **Replace** (short-ships and is late, and has past-due invoices).
- **Main Street Mercantile** placed a big holiday order (gift sets → candles → wax and oils), which drives most of the MRP shortages; use **Pegging** to show it.
- **Cache Valley Goods** has a partially shipped order with backordered lines.
- **Quality:** Beehive Honey (beeswax blend) has the highest scrap rate (frosting, sinkholes) and "wick drowned" returns; Tie-Dye Ty gets "weak scent throw" returns.
- **Liz's Lavender soap** has been out of production for a month, so it's nearly gone at the storefront. Ring up more bars than are on the shelf to show the POS stock block and "check other locations".
- These story points are set up deterministically at the end of the seed, so they appear no matter what day you run it. `docs/phase1-database-test.md` is a hand-run test script for the database.

### Suggested 10-minute flow

1. **Cashier on phone + manager on laptop.** Ring up a sale on the phone (scan a label with the camera); the manager's dashboard updates live.
2. Return a candle for **TUNNELING** to QA Hold; show the GL reversal in Financials → General ledger.
3. A customer places a pickup order, which pops up in the cashier's queue. Fulfil it.
4. **Reorder:** change the ordering cost in the panel and watch every EOQ change; click *Show math*.
5. **MRP:** run it, open the FO-COCOA record (past-due release), click *Pegging*, then convert planned orders.
6. **Production:** issue (shortage dialog), then complete with scrap and show actual vs standard cost.
7. **Planner:** drag to +40% and watch which materials run out and when.
8. **Suppliers:** scorecard and past-due invoices; pay one.

## 6. Troubleshooting

- **"config.js still has placeholder values"**: fill in step 3.
- **Login says "Email or password is incorrect"**: re-run `04_seed.sql` (it recreates the demo users).
- **"Realtime offline" badge**: the app still works; refresh to reconnect. Realtime needs `03_rls.sql` to have run (it adds the tables to the `supabase_realtime` publication).
- **Camera does not open**: the site must be HTTPS (GitHub Pages is), the browser needs camera permission, and on iPhone use Safari. You can always type the code and press Enter. USB scanners work in any scan box.
- **Labels print the wrong size**: print at 100% / "Actual size", margins none, letter paper.
- **The Database workflow fails with a connection error**: use the *Session pooler* string (port 5432, user `postgres.<project-ref>`), not the direct connection (GitHub's servers can't reach the direct host), and check the password in the secret.
- **The seed timed out in the SQL editor**: run it again (it starts with `set statement_timeout = 0`). It normally finishes in under a minute.

## 7. Repo layout

```
index.html            app shell (loads libraries from CDNs)
config.js             Supabase URL + anon key (edit me)
css/styles.css        brand styles (sage #9CAF88, tan #C8A27A, cream #F5EBDD)
assets/logo-mark.svg  logo
js/app.js             auth, role-based navigation, router, realtime status
js/lib/               db client, UI kit, scanner, realtime bus, printable docs, product mock-ups
js/pages/             one module per screen (shop, track and visit are also public)
js/public/site.js     public storefront layout (header, nav, footer, store hours)
sql/01..06            database (run in order; 05 = public storefront, 06 = extra demo customers)
.github/workflows/    database.yml: applies SQL to Supabase on push, plus the manual reset
```

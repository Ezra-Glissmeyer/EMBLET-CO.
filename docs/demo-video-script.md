# Emblet Co. mini-ERP — backend teaching video: narration script

Video: `teaching-video/emblet-backend-walkthrough.mp4` (14 min 55 s, 24 slides). Each section below gives the timestamp, slide title and **narration** (word for word), followed by an *on-screen* note with the exact files, functions, tables and formulas on the slide.

All numbers come from the **live** Supabase project on **Nov 30, 2026**. If you re-run the SQL (you should, see the first ⚠ Gap), the history is regenerated relative to the day you run it. The formulas stay the same, but some example numbers will be different. Re-check them in the app before quoting them.



## 0:00 — How the Emblet Co. mini-ERP works, under the hood

**Narration**

Welcome. This video explains how the Emblet Co. mini E R P works under the hood. You know the business side already, so for each feature I'll say what happens in plain language, then show the code or table that does it. Every number comes from our live Supabase database on November thirtieth.



## 0:17 — Before the demo: one thing to fix first

**Narration**

First, a gap to fix before the demo. The live database is older than the code. It was seeded on November thirteenth and the S Q L files were never re-run after the later fixes. So the live settings table is missing the return window column, and saving the Settings page will fail. Team test sales have also changed the demo story. The fix: the night before the demo, run S Q L files one through four, in order, in the Supabase S Q L editor.

<details><summary>On screen</summary>

```text
⚠ Gap — the live database is older than the code. It was seeded on Nov 13 and never re-run after the later fixes.
Live settings has no return_window_days column → saving the Settings page fails.
An old view v_on_hand is still there (harmless, but leftover).
Team test sales since then changed the story: 0 items below ROP, and only 2 planned orders in MRP.
Fix: Supabase → SQL Editor → run 01_schema.sql, 02_functions.sql, 03_rls.sql, 04_seed.sql in that order. The seed resets the story with dates relative to the day you run it.
```
</details>



## 0:44 — Architecture: three layers, no custom server  
*Section: Big picture*

**Narration**

Here's the big picture: three layers and no server of our own. The browser layer is a static website on GitHub Pages, with one JavaScript file per screen in the pages folder. Those pages talk to Supabase through one shared client in db dot j s, using the public key from config dot j s plus the user's login token. Supabase provides Auth for logins, a REST A P I for tables and functions, and Realtime for change events. Underneath is Postgres, and that's the key idea: the business logic lives in the database. Every transaction, like a sale or a receipt, is one Postgres function, called with r p c. We use no edge functions; our functions run inside the database instead.

<details><summary>On screen</summary>

```text
Browser — GitHub Pages
index.html · js/app.js (router) · js/pages/*.js (one file per screen)
plain HTML/CSS + JavaScript modules · Chart.js · JsBarcode · html5-qrcode
⬇ supabase-js client (js/lib/db.js) with the publishable key from config.js + the user's login token
Supabase API
Auth
logins / tokensREST (PostgREST)
tables, views, rpc()Realtime
change events
⬇ every request runs as that user → Row-Level Security decides what they can see
Postgres database — where the business logic lives
~40 tables
01_schema.sqlRPC functions + triggers
02_functions.sqlRLS policies + grants
03_rls.sql
No edge functions and no service-role key: all logic is inside Postgres functions.
```
</details>



## 1:27 — Main tables and how they connect  
*Section: Big picture*

**Narration**

Now the tables, in groups. Master data: items, with S K U, barcode, price, average cost and lead time; bom lines, saying which components go into each parent; plus locations, suppliers, customers, reason codes and settings. Inventory: inventory transactions is the ledger, one row per movement, and inventory balances holds the current quantity per item and location. Then sell, make and buy: sales, sales orders and returns; production orders and the M R P tables; purchase orders, receipts and supplier invoices. Money is the general ledger, G L entries. Users are Supabase's users table, our profiles table with each role, and customers. Every document stamps its number on its ledger and G L rows, so you can trace anything.

<details><summary>On screen</summary>

```text
Master data
items (SKU, barcode, type, price, avg_cost, lead time, ROP/EOQ settings)
bom_lines parent → component, qty_per
locations (WKS · WHS · STR · QAH) · suppliers · supplier_items · customers · reason_codes · settings
Inventory
inventory_transactions — the ledger (append-only)
↓ trigger
inventory_balances item × location qty
lots (pour date, sellable date)
Sell
sales → sale_lines → payments
sales_orders → so_lines
returns → return_lines · exchanges
ar_invoices → ar_payments
Make & plan
production_orders
mrp_runs → mrp_lines · mrp_pegging
Buy
purchase_orders → po_lines
po_receipts → receipt_lines
ap_invoices → ap_payments
Money
gl_accounts → gl_entries (journal_id groups balanced lines)
Users
auth.users → profiles (role) → customers
Almost every table points to items.id and many to locations.code. Every document (sale, PO, MO…) writes rows to the ledger and the GL with its document number as ref_no.
```
</details>



## 2:15 — Two sources of truth: the inventory ledger and the general ledger  
*Section: Big picture*

**Narration**

Two rules sit under every feature. Rule one: nobody types over a quantity. A function adds a row to the inventory ledger, and this trigger adds that quantity to the balance for that item and location. If the balance would go below zero, it raises an insufficient stock error and the whole transaction is cancelled. A second trigger blocks editing or deleting ledger rows. Rule two is money. The helper app dot g l writes one debit or credit, and g l check refuses any journal that doesn't balance. That's why the trial balance is always zero.

<details><summary>On screen</summary>

```text
sql/02_functions.sql
create trigger inventory_ledger_apply
after insert on inventory_transactions
for each row execute function app.trg_apply_ledger();
-- inside the trigger:
insert into inventory_balances(item_id, location_code, qty)
values (new.item_id, new.location_code, new.qty)
on conflict (item_id, location_code)
do update set qty = inventory_balances.qty + excluded.qty;
if v_new < 0 then raise exception 'INSUFFICIENT_STOCK ...';
-- and a second trigger blocks UPDATE/DELETE:
'The inventory ledger is append-only'
Never edit a quantity. Post a ledger row; the trigger updates the balance.
Stock can't go negative — the trigger refuses.
Money side: app.gl() writes one debit or credit; app.gl_check() refuses a journal whose debits ≠ credits.
Proof: v_ledger_reconciliation compares ledger value with GL accounts 1200 / 1210 / 1250.
```
</details>



## 2:48 — Logins, roles and Row-Level Security  
*Section: Big picture*

**Narration**

Logins: Supabase Auth checks the password, and each user's role is in the profiles table: manager, cashier, production, customer, or admin. Self sign-ups become customers through a trigger. In the browser, nav dot j s only hides menu links. The real security is Row Level Security in the database. These policies let staff read items, only managers change them, and customers see only their own orders. Every transaction function also starts with require role, so a customer can't post a sale even from the browser console, and customers never see cost columns.

<details><summary>On screen</summary>

```text
RoleHome screenCan do
| manager / admin | Dashboard | everything; admin also changes roles
| cashier | Point of Sale | POS, sales orders, returns, inventory view
| production | Production | production, purchasing, MRP, reorder
| customer | Shop | own orders only — no costs
Role lives in profiles.role. New sign-ups → trigger handle_new_user makes them a customer.
Menu: js/lib/nav.js (ROUTES, roles per page) — this only hides links.
sql/03_rls.sql · sql/02_functions.sql
-- the real lock is in the database (sql/03_rls.sql)
create policy items_read on items for select
to authenticated using ((select app.is_staff()));
create policy items_write on items for all
to authenticated using ((select app.is_manager()));
-- every transaction function starts with:
v_uid := app.require_role(array['manager','cashier']);
-- customers only see their own orders:
using (customer_id = app.my_customer_id())
```
</details>



## 3:23 — POS: what happens when you click Charge  
*Section: 1 · Point of Sale*

**Narration**

Capability one, point of sale. When the cashier clicks Charge, pos dot j s makes exactly one call: r p c post sale. In one transaction, that function checks the role, prices the lines, applies discounts, takes the tax rate from settings, saves the sale and its lines, and freezes each item's average cost on the line. Then it posts a minus one ledger row per item at the storefront, so the trigger lowers the balance, and it writes the journal. Real receipt R 7 0 5 9: two twenty four dollar candles plus three forty eight tax is fifty one forty eight. Cash is debited fifty one forty eight, revenue credited forty eight, sales tax payable credited three forty eight, and cost of goods sold debited eight sixty against finished goods inventory. If any step fails, nothing is saved.

<details><summary>On screen</summary>

```text
Point of Sale (cashier)
ScreenPoint of Sale (manager, cashier)
Codejs/pages/pos.js → rpc post_sale → app._post_sale
Tablessales, sale_lines, inventory_transactions → inventory_balances, gl_entries, payments
Real receipt R-07059 · Storefront · card
| Ezra's Embers + Ethan's Evergreen | 2 × $24.00 = $48.00
| Sales tax 7.25% (from settings) | $3.48
| Total | $51.48
GLDebitCredit
| 1000 Cash | 51.48 |
| 4000 Sales revenue |  | 48.00
| 2100 Sales tax payable |  | 3.48
| 5000 COGS | 8.60 |
| 1210 Inventory – finished |  | 8.60
Ledger: 2 rows, type SALE, location STR, qty −1 each at avg cost $4.3625 and $4.2372 → STR balance drops by 1 each.
```
</details>



## 4:11 — Inventory: locations, transfers, adjustments, backorders  
*Section: 2 · Inventory*

**Narration**

Capability two, inventory. There are four locations: workshop, warehouse, storefront, which is the only place you sell from, and Q A hold, which is never sellable. Each tab on the Inventory screen calls one function. A transfer writes two ledger rows, minus at the source and plus at the destination, at the same cost, so no G L entry. An adjustment writes one ledger row with a reason code, and each reason code maps to a G L account, like damaged to write off expense. A cycle count posts the difference between counted and expected. For backorders, f n backorders takes open quantity minus on hand, and the estimated available date is the earliest open purchase or production order. Gap: it doesn't check whether that order is big enough or already late, so order 2 6 3 currently shows a date in the past.

<details><summary>On screen</summary>

```text
Inventory → grid · Transfer · Adjust · Cycle count · Item ledger
ScreenInventory (tabs) · Items & BOMs
Codejs/pages/inventory.js → rpc transfer_inventory, adjust_inventory, cycle_count, fn_inventory_grid
Tablesinventory_transactions, inventory_balances, reason_codes, gl_entries
4 locations: WKS Workshop, WHS Warehouse, STR Storefront (sellable), QAH QA Hold (not sellable).
Transfer: two ledger rows, −qty at the source, +qty at the destination, same cost. No GL entry (value doesn't change).
Adjustment: one ledger row with a reason code; the reason's GL account gets the cost, e.g. DAMAGED → 5100 Write-off, CYCLE_COUNT → 5200 Adjustment.
Cycle count: you type what you counted; it posts the difference as an adjustment.
Backorders: fn_backorders: short = open qty − on hand. Estimated available = earliest open PO expected date or production-order finish; otherwise today + lead time.
⚠ Gap — the estimate uses the earliest open order even if it is too small or already late. Live: SO-00263 shows Nov 25, from a production order that is past due.
```
</details>



## 4:59 — Barcodes: from a scan to an item  
*Section: 3 · Barcode*

**Narration**

Capability three, barcodes. Each item has a barcode value, and the Barcode Labels page draws it as Code 128 and prints a label sheet. How does a scan become an item? A U S B scanner just types the code and presses Enter. The camera option reads the same barcode with the html5 Q R code library. Both feed one reusable component, scan field, which calls find item. That checks the items already loaded for a matching barcode or S K U, and if none, asks the database with f n lookup item. The same scanner is used on point of sale, returns, inventory and receiving.

<details><summary>On screen</summary>

```text
Barcode Labels → print Code 128 labels (JsBarcode)
Labels: labels.js draws each item's items.barcode as Code 128 with JsBarcode and prints a sheet.
Scanning: scanner.js → scanField(). A USB scanner just "types" the code and presses Enter. The camera button uses html5-qrcode.
Lookup: db.js → findItem() checks the cached item list for a matching barcode or SKU. If not found, it asks the database.
sql/02_functions.sql
create function public.fn_lookup_item(p_code text) ...
perform app.require_role(array['manager','cashier','production']);
return query select ... from items i
where upper(i.barcode) = upper(trim(p_code))
or upper(i.sku)     = upper(trim(p_code)) limit 1;
Used on POS, Returns, Inventory, Production and Purchasing receiving — one reusable component.
```
</details>



## 5:37 — Sales orders and the status flow  
*Section: 4 · Sales orders*

**Narration**

Capability four, sales orders, for wholesale and online pickup. The status flow is order placed, partially fulfilled, fulfilled, or cancelled or closed short. Creating an order saves only the header and lines. No stock or money moves, because nothing shipped. Fulfill ships whatever is on hand and reuses the exact same internal function as point of sale, so you get an I N V document, ledger rows and a journal. Wholesale is charged to accounts receivable with an invoice due in the customer's terms. Anything short stays open as a backorder, and the status becomes partially fulfilled.

<details><summary>On screen</summary>

```text
Sales Orders → Backorders tab
ScreenSales Orders (tabs: Open · Backorders · All · A/R)
Codejs/pages/orders.js → rpc create_sales_order, fulfill_sales_order, close_/cancel_sales_order, record_customer_payment
Tablessales_orders, so_lines → sales / sale_lines, ar_invoices, ledger, GL
ORDER_PLACED→PARTIALLY_FULFILLED→FULFILLED
CANCELLED or CLOSED (short-closed)
Create: header + lines only. No stock moves and no money yet.
Fulfill: ships what's on hand at that location. Calls the same app._post_sale as POS, so you get an INV- document, ledger rows and GL.
Wholesale is charged to 1100 A/R and creates an ar_invoices row due in the customer's terms (default 30 days, from settings).
Anything short stays open as a backorder, and the status becomes PARTIALLY_FULFILLED.
```
</details>



## 6:11 — Returns: reversing revenue and cost  
*Section: 5 · Returns & exchanges*

**Narration**

Capability five, returns and exchanges. You find the receipt, pick the lines, and give each a reason code and a disposition. Restock puts goods back on the shelf, Q A hold sends them to the hold location, and scrap writes them off. To reverse revenue, the function debits sales returns, a contra revenue account, debits sales tax, and credits cash or receivables. To reverse cost, it uses the cost frozen on the original sale line, debiting inventory and crediting cost of goods sold, or for scrap, moving it to write off expense. An exchange is a return plus a new sale, linked together. In one real exchange the customer swapped a twenty five dollar candle for a twenty four dollar one and got a dollar seven back.

<details><summary>On screen</summary>

```text
cost reversed at the ORIGINAL sale line unit_cost
-- per returned line (sql/02_functions.sql · app._process_return)
RESTOCK : +qty at the store            Dr 1210 Inventory / Cr 5000 COGS
QA_HOLD : +qty at QAH (not sellable)   Dr 1210 Inventory / Cr 5000 COGS
SCRAP   : +qty then -qty at QAH        Dr 5100 Write-off / Cr 5000 COGS
-- whole return
Dr 4200 Sales returns   Dr 2100 Sales tax   Cr 1000 Cash (or 1100 A/R)
ScreenReturns & Exchanges (find receipt → pick lines, reason, disposition)
Codejs/pages/returns.js → rpc process_return / process_exchange
Tablesreturns, return_lines, exchanges, ledger, gl_entries, payments, ar_invoices
Every line needs a reason code. Quality reasons such as TUNNELING or WET_SPOTS show in red in reports.
Limits: never more than was bought minus earlier returns (database). Return window (return_window_days) is checked on the screen only.
Exchange: a return and a new sale (channel EXCHANGE, receipt EX-) linked in exchanges.
Real exchange EX-00037: returned a $25 candle (refund $26.81 incl. tax), took a $24 item ($25.74) → price difference −$1.07 back to the customer.
QA tab: goods in QAH are later released to stock or scrapped with an adjustment.
```
</details>



## 6:54 — Production orders: BOM consumption and cost roll-up  
*Section: 6 · Production*

**Narration**

Capability six, production. The flow is planned, in progress, completed. Issue explodes the bill of materials, quantity times each component's quantity per, and refuses if anything is short. It takes materials out of the workshop and moves their cost from raw materials into work in process. Complete records good units and scrap with a reason. The cost roll up divides total component cost by good units only, so scrap is absorbed. Production order 1 7 7: 284 mini tins started, 280 good, 4 scrapped for air bubbles. Six oh five seventy seven divided by 280 is two dollars sixteen each, about one and a half percent over standard. Completion also creates a lot with a cure date. Gap: rework isn't tracked separately from scrap.

<details><summary>On screen</summary>

```text
Production (production role)
PLANNED→ Issue →IN_PROGRESS→ Complete →COMPLETED
ScreenProduction
Codejs/pages/production.js → rpc create_/issue_/complete_/cancel_production_order
Tablesproduction_orders, bom_lines, ledger, lots, items.avg_cost, gl_entries
Issue: explodes the BOM: qty × qty_per for each component. Refuses if anything is short (SHORT_COMPONENTS). Ledger PROD_ISSUE at WKS; Dr 1250 WIP / Cr 1200 Raw materials.
Complete: you enter good units and scrap with a reason. Good units go into stock; Dr 1210 / Cr 1250. A lot is created with a cure date.
MO-00177 Mini Tie-Dye tin: 284 started, 280 good, 4 scrap (AIR_BUBBLES)
unit cost = component cost ÷ good units = $605.77 ÷ 280 = $2.1635
standard $2.133 → variance +1.4% (scrap cost is carried by the good units)
⚠ Gap — rework is not tracked separately: there is one "Scrapped / rework" quantity and no rework order.
```
</details>



## 7:41 — Production report: the metrics  
*Section: 6 · Production*

**Narration**

The production report calls f n production metrics. For the last ninety days: forty one orders, first pass yield ninety seven percent, which is good divided by started, and scrap rate two point nine percent, mostly wicks off center. Only forty six percent finished on time, a good talking point. Cycle time averages nineteen hours, throughput is seven units an hour, and cost variance against standard is about three percent. Standard cost comes from a roll up through the bill of materials.

<details><summary>On screen</summary>

```text
sql/02_functions.sql
-- fn_production_metrics(p_from, p_to)  (last 90 days, live)
orders                      41
first_pass_yield_pct     97.1   = good ÷ started  (5,757 ÷ 5,926)
scrap_rate_pct            2.9   = scrap ÷ started (169 ÷ 5,926)
on_time_pct              46.3   = finished by planned finish
avg_cycle_time_hrs       19.3   = finish − start
throughput_units_per_hr   7.3   = good units ÷ hours
avg_cost_variance_pct     2.9   = |actual − standard| ÷ standard
scrap by reason: WICK_OFF_CENTER 40 · WET_SPOTS 32 · SINKHOLE 29 ...
Production → Report tab calls this one function and draws the charts.
Standard cost comes from app.rollup_std_cost: the sum of component cost × qty_per through the BOM, recursively for gift sets.
That's 6 metrics, and the requirement asks for at least 3.
Talking point: on-time is only 46% because orders finish later than their planned finish date.
```
</details>



## 8:10 — Purchase orders: expected date, receiving, average cost  
*Section: 7 · Purchasing*

**Narration**

Capability seven, purchasing. A purchase order is created as order sent, and its expected date is the order date plus the supplier's quoted lead time. P O 2 4 4 to Beehive Label and Box was ordered November fourth, expected the fourteenth, and received the twenty third: nine days late, which feeds the scorecard. Receiving adds stock, debits raw materials against accounts payable, creates a supplier invoice, and updates weighted average cost: on hand times old average, plus quantity times new cost, divided by the new total. Sixteen tins at two twenty plus 280 at two sixteen gives two dollars sixteen point five seven.

<details><summary>On screen</summary>

```text
Purchasing → PO list, receive, A/P
ScreenPurchasing · Suppliers & Scorecard
Codejs/pages/purchasing.js → rpc create_purchase_order, receive_purchase_order, close_purchase_order, record_supplier_payment
Tablespurchase_orders, po_lines, po_receipts, receipt_lines, ap_invoices, ap_payments, ledger, GL
ORDER_SENT→PARTIALLY_RECEIVED→RECEIVED / CLOSED
Expected date = order date + supplier's quoted lead days. PO-00244 (Beehive Label & Box, 10 days): ordered Nov 4 → expected Nov 14 → received Nov 23 = 9 days late (saved in po_receipts.days_late).
Receive: ledger PO_RECEIPT +qty; Dr 1200 / Cr 2000 A/P; an ap_invoices row due in the supplier's terms.
Weighted-average cost (app.receive_cost): new avg = (on hand × avg + qty × cost) ÷ (on hand + qty)
Mini Tie-Dye: (16 × $2.2043 + 280 × $2.1635) ÷ 296 = $641.04 ÷ 296 = $2.1657
POs are "sent" the moment they're created; there's no draft or approval step.
```
</details>



## 8:49 — Reorder rules: ROP and EOQ, live  
*Section: 7 · Purchasing*

**Narration**

Reorder rules are calculated live by reorder core. Take the large gift box. Daily usage over ninety days is zero point eight nine, including boxes used inside gift sets, with a standard deviation of one point five eight. Safety stock is z, one point six five, times that deviation, times the square root of the ten day lead time: eight point two five. The reorder point is usage times lead time plus safety stock: seventeen point one four. For E O Q, annual demand is three twenty four, ordering cost forty five dollars, and holding cost twenty five percent of two seventy five. The square root of two D S over H rounds up to 207. On hand is only four, but 210 are on order, so it's O K.

<details><summary>On screen</summary>

```text
Reorder Review (periodic review)
Large Gift Box (BOX-LG) — live numbers
| Daily usage d (last 90 days, incl. use inside gift sets) | 0.889 / day, σ 1.581
| Lead time L · service z (settings) | 10 days · 1.65
| Safety stock = z × σ × √L = 1.65 × 1.581 × 3.162 | 8.25
| ROP = d × L + SS = 8.89 + 8.25 | 17.14
| Annual demand D = 0.889 × 365 · order cost S | 324.4 · $45
| Holding H = 25% × $2.75 | $0.6875
| EOQ = √(2DS ÷ H) = √(2 × 324.4 × 45 ÷ 0.6875) | 207
| Position = on hand 4 + on order 210 | 214 → OK
app.reorder_core() · status BELOW_ROP / REVIEW (position ≤ ROP + d × 7-day review) / OK · suggested = max(EOQ, ROP + d × review − position, MOQ) · order-by = today + (position − ROP) ÷ d. All settings editable on Settings and per item.
```
</details>



## 9:34 — Six months of history and the supplier scorecard  
*Section: 7 · Purchasing*

**Narration**

Where did the history come from? The seed file simulates about fourteen months day by day, with a fixed random seed so it's repeatable, and it calls the same functions as the app, so all history has real ledger and G L rows. Demand is scent seasonality, times day of week, times a growth trend, and suppliers have personalities, like Great Basin being late most of the time. The scorecard is forty percent on time, thirty percent fill rate, and thirty percent lead time accuracy. Sage and Ember scores eighty two point nine, between seventy five and ninety, so Watch. Great Basin scores sixty one: Replace.

<details><summary>On screen</summary>

```text
Where the history came from — sql/04_seed.sql
A day-by-day simulation of ~14 months (first sale Sep 15, 2025), using a fixed random seed so it's repeatable.
It calls the same internal functions as the app (app._post_sale, _receive_po, _complete_mo…), so the history is real ledger and GL activity.
Demand = scent seasonality × day of week × growth trend; plus wholesale orders, pickups, ~3% returns and monthly expenses.
Suppliers have "personalities": Great Basin is late about 62% of the time (3–7 days) and often short-ships.
sql/02_functions.sql
-- v_supplier_scorecard
score = 0.4 × on_time% + 0.3 × fill% + 0.3 × lead_accuracy%
lead_accuracy = 1 − |avg actual lead − quoted| ÷ quoted
KEEP ≥ 90 · WATCH ≥ 75 · else REPLACE   (settings)
SupplierOn-timeFillLead acc.Score
| Bonneville | 100 | 100 | 99.1 | 99.7 | KEEP
| Sage & Ember | 65.8 | 100 | 88.6 | 82.9 | WATCH
| Great Basin | 38.2 | 72.7 | 78.6 | 60.7 | REPLACE
Sage & Ember: 0.4×65.8 + 0.3×100 + 0.3×88.6 = 26.3 + 30 + 26.6 = 82.9
```
</details>



## 10:11 — MRP, step by step  
*Section: 8 · MRP*

**Narration**

Capability eight, M R P. Step one: low level codes, so gift sets are planned first, then candles, then raw materials, and each level's planned orders become the next level's demand. Step two: gross requirements, from open sales orders in the week requested, plus components of planned production. Step three: scheduled receipts, from open purchase and production orders. Step four: projected on hand is last week plus receipts minus gross, excluding Q A hold. If it goes negative, that's the net requirement, covered by a planned order, lot for lot or at least the E O Q. The order by date is the week start minus lead time. Cozy Cabin Kit: fifteen on hand plus seventy three in production, minus ninety one ordered, is minus three. So we plan three, with a one day lead time, which was yesterday: past due. Pegging shows which customer orders caused it, and Convert turns planned orders into real ones.

<details><summary>On screen</summary>

```text
MRP → planned orders + time-phased records
Low-level codes: plan gift sets first, then candles, then wax and fragrance, so each level's planned orders become the next level's demand.
Gross requirements: open sales-order qty in the week requested, plus components of planned production orders.
Scheduled receipts: open POs by expected date, open production orders by planned finish.
Projected on hand = last week + receipts − gross. On hand excludes QA Hold.
If it's negative → net requirement → planned order (lot-for-lot, or max(net, EOQ)).
Release (order-by) date = week start − lead time. In the past → "past due".
Explode planned orders into components; record pegging (which customer order caused it).
Cozy Cabin Kit, week of Nov 30: on hand 15 + scheduled 73 (MO-00180) − gross 91 (5 customer orders) = −3
→ net 3 → planned 3 → release Nov 30 − 1 day = Nov 29: past due
app._run_mrp → mrp_runs, mrp_lines, mrp_pegging · "Convert" button → create_purchase_order / create_production_order
```
</details>



## 11:08 — Financial reporting: built only from the GL  
*Section: 9 · Financials*

**Narration**

Capability nine, financials. The P and L function adds up G L entries by account for your dates. Nothing is stored as a total. Over twelve months, net sales are two hundred twenty three thousand, gross profit about one hundred seventy two thousand, a seventy seven percent margin, and net income about sixteen thousand six hundred. Valuation is each balance times average cost, shown beside the G L account so you can see they agree within pennies. Turnover is cost of usage divided by average inventory: two point eight eight turns, about a hundred twenty seven days on hand. It's live because every transaction writes its journal the moment it happens.

<details><summary>On screen</summary>

```text
Financials → P&L · Inventory valuation · Turnover · GL
P&L, last 12 months (fn_pnl)
| Gross sales (4000) | $229,927.52
| − Discounts (4100) − Returns (4200) | −3,665.82 −2,984.80
| Net sales | $223,276.90
| − COGS (5000) | −51,316.20
| Gross profit (77%) | $171,960.70
| − write-offs, adj., opex · + purchase discounts | …
| Net income · trial balance | $16,602.16 · 0.00
Valuation (v_inventory_valuation) = Σ balance × avg_cost: raw $11,593.80 (GL $11,593.77) · FG $11,996.93 (GL $11,997.35) · WIP $203.33. The pennies are average-cost rounding.
Turnover (fn_turnover) = cost of usage ÷ avg inventory (start, each month-end, end): overall 2.88 turns → 365 ÷ 2.88 = 127 days on hand; FG 6.89, RM 5.31.
```
</details>



## 11:47 — Manager dashboard and reports  
*Section: 10 · Manager reports*

**Narration**

Capability ten, manager reports. The dashboard calls one function, f n dashboard K P Is, for every tile: today's sales, margin, items below reorder point, open and late orders, past due invoices and production. The Reports page adds sales by period, location and channel, top sellers, slow movers, profit by scent, returns by reason and the supplier scorecard, by day, week or month. Our Holiday Planner runs M R P with a demand multiplier.

<details><summary>On screen</summary>

```text
Dashboard — every tile from fn_dashboard_kpis()
Dashboard (dashboard.js): one call to fn_dashboard_kpis. Today's sales $238.50 / 8 transactions, 30-day margin 76.7%, 10 open POs (7 late), 10 past-due invoices $4,465.77, QA hold 59.
Reports (reports.js): fn_sales_summary (by period, location, channel), fn_item_sales (top sellers, slow movers, profit by scent), fn_returns_by_reason, fn_reorder_metrics, v_supplier_scorecard.
Choose dates and Day / Week / Month to see the seasonality. Export CSV.
Holiday Planner (planner.js, our extra feature): fn_forecast + MRP with a demand multiplier.
```
</details>



## 12:17 — Customer portal and pickup ordering  
*Section: 11 · Customer portal*

**Narration**

Capability eleven, the customer portal. The shop reads v catalog, a view with prices and availability and no cost columns. A pickup order calls the same create sales order function staff use, at the storefront. The page refuses Sundays, and wholesale logins see wholesale prices. When the cashier fulfills it, the sale posts and the receipt shows in My Orders. Security means customers only see their own orders. Gap: availability doesn't update live for customers, because security hides inventory balances from them, so they need to reload.

<details><summary>On screen</summary>

```text
Shop Emblet (customer)
Shop (shop.js) reads v_catalog: a view with names, prices and availability per location, and no cost columns.
Place pickup order → rpc create_sales_order with channel ONLINE_PICKUP at STR. Sundays are refused by the page (store closed). Wholesale logins see 55% prices and Net 30.
Staff fulfill it in Sales Orders → that posts the sale (INV-) and the receipt appears in My Orders.
RLS: a customer reads only sales_orders where customer_id = app.my_customer_id().
⚠ Gap — the shop subscribes to stock changes, but RLS hides inventory_balances from customers, so availability only updates when they reload.
```
</details>



## 12:51 — Multi-user live updates (Realtime)  
*Section: 12 · Multi-user*

**Narration**

Capability twelve, live multi user updates. Ten tables are in Supabase's realtime publication, so every change is broadcast. Realtime dot j s opens one subscription using the user's token, so security applies to events too. Each page registers with on change for the tables it cares about. Events are grouped for a third of a second, then the page re-runs its queries. The browser never does the math, so everyone sees the same numbers. To demo it, open the dashboard in one window and make a sale in another; the tile changes in about a second.

<details><summary>On screen</summary>

```text
sql/03_rls.sql · js/lib/realtime.js
-- sql/03_rls.sql: tables that broadcast changes
alter publication supabase_realtime add table
inventory_balances, sales, sales_orders, so_lines, purchase_orders,
production_orders, returns, ap_invoices, settings, items;
// js/lib/realtime.js — one channel for the whole app
sb.realtime.setAuth(session.access_token);   // events respect RLS
channel.on('postgres_changes', { event:'*', schema:'public', table:t }, fire);
// any page:
onChange(['inventory_balances','sales'], () => load(), 350);
Postgres tells Supabase Realtime about every insert/update on those 10 tables.
The browser has one subscription. Pages register with onChange(tables, fn).
Changes are grouped for about 0.35 s, then the page re-queries. The browser never does the math itself.
Demo: dashboard open in one window, sale in another → tile updates in ~1 s. A new pickup order → toast "New pickup order" for staff.
The green "● Live" dot in the top bar shows the connection.
```
</details>



## 13:25 — ⚠ Gaps to fix (or explain) before the demo  
*Section: Wrap-up*

**Narration**

Here are the gaps together. One, re-run the S Q L on the live database. Two, backorder dates can be too optimistic or in the past. Three, rework isn't separate from scrap. Four, the customer shop isn't live. Five, there's no list of past receipts. Six, the return window and the no Sundays rule are only checked in the browser. Seven, cure dates aren't enforced at the register. And by design there are no edge functions, and purchase orders have no draft or approval step.

<details><summary>On screen</summary>

```text
Live database is out of date. Re-run 01 → 04 the night before. Without it, Settings save fails.
Backorder estimated date uses the earliest open order, even if it's too small or already late (it can show a past date).
Rework isn't tracked separately from scrap.
Customer shop availability isn't live (RLS blocks those events); a reload updates it.
No sales-history (receipts list) screen. Receipts can be found through Returns lookup or the Item ledger.
Return window and the Sunday pickup rule are checked in the browser only, not inside the database functions.
Lot cure dates are recorded and shown, but selling an uncured lot isn't blocked.
No edge functions: by design, all logic is in Postgres functions. POs have no draft or approval step.
```
</details>



## 13:54 — Cheat sheet  
*Section: Wrap-up*

**Narration**

Here's the one screen cheat sheet: each capability, its screen, the code behind it, and its main tables. Pause here to copy it; it's also in the script document.



## 14:04 — 5 questions your professor is likely to ask  
*Section: Wrap-up*

**Narration**

Five likely professor questions. One: where's the business logic? In Postgres functions, so each transaction is all or nothing, and the database enforces security. Two: how do you know on hand is right? The ledger is append only, a trigger keeps balances, and valuation reconciles to the G L. Three: how is cost calculated? Weighted average, updated on every receipt and completion, frozen on the sale, and reversed at that cost on returns. Four: what stops customers from seeing costs? Row level security, column grants, a cost free catalog view, and role checks in every function. Five: how does M R P decide? Gross requirements minus projected on hand and scheduled receipts give net requirements, then lot sizing and a lead time offset, level by level. Good luck with the demo.



## Cheat sheet

| Capability | Screen | Main code (js/pages + rpc) | Main tables |
|---|---|---|---|

| Point of Sale | Point of Sale | pos.js · post_sale | sales, sale_lines, ledger, gl |

| Inventory | Inventory · Items & BOMs | inventory.js · items.js · transfer/adjust/cycle_count | inventory_transactions → balances |

| Barcode | Barcode Labels · any scan box | labels.js · scanner.js · findItem / fn_lookup_item | items.barcode |

| Sales orders | Sales Orders | orders.js · create/fulfill_sales_order | sales_orders, so_lines, ar_invoices |

| Returns | Returns & Exchanges | returns.js · process_return/exchange | returns, return_lines, exchanges |

| Production | Production | production.js · issue/complete_production_order | production_orders, lots, bom_lines |

| POs & suppliers | Purchasing · Suppliers · Reorder | purchasing.js · suppliers.js · reorder.js | purchase_orders, po_receipts, ap_invoices |

| MRP | MRP · Holiday Planner | mrp.js · run_mrp | mrp_runs, mrp_lines, mrp_pegging |

| Financials | Financials | financials.js · fn_pnl, fn_turnover | gl_entries, v_inventory_valuation |

| Manager reports | Dashboard · Reports | dashboard.js · reports.js · fn_dashboard_kpis | sales, items, gl (read only) |

| Customer portal | Shop · My Orders | shop.js · myorders.js · create_sales_order | v_catalog, sales_orders |

| Realtime | "● Live" everywhere | realtime.js · onChange | publication supabase_realtime |


All SQL: `sql/01_schema.sql` (tables), `sql/02_functions.sql` (logic, views, report functions), `sql/03_rls.sql` (security + Realtime), `sql/04_seed.sql` (history).


## 5 likely professor questions (short answers)


1. **Where is the business logic, and why not in JavaScript?** In Postgres functions called with rpc. One call is one database transaction, so a sale can never be half-saved, and security is enforced by the database, not the browser.

2. **How do you know on-hand is right?** Quantities are never edited. The ledger is append-only, and a trigger keeps balances. Valuation is reconciled to GL 1200/1210/1250 on the Financials page.

3. **How is cost calculated?** Weighted-average cost, updated on every receipt and production completion. The sale line freezes that cost, and returns reverse at it.

4. **What stops a customer from seeing costs or other orders?** Row-Level Security policies plus column grants. Customers read v_catalog (no cost) and only their own orders, and RPCs check require_role.

5. **How does MRP decide what and when to order?** Gross from sales orders, minus projected on hand and scheduled receipts = net. Lot-for-lot or EOQ. Release = need week − lead time, level by level through the BOM.


## ⚠ Gap list (fix or be ready to explain)

1. **Live database is out of date** (seeded Nov 13; later SQL fixes never run). Run `01 → 02 → 03 → 04` in the SQL Editor the night before. Until you do, saving Settings fails because `settings.return_window_days` is missing.
2. **Backorder "estimated available" date** (`fn_backorders`) takes the earliest open PO or production order, even if it's too small or already late. Live, SO-00263 shows Nov 25, which is in the past.
3. **Rework** isn't tracked separately. There's one "Scrapped / rework" quantity and no rework order.
4. **Customer shop availability isn't live.** `shop.js` subscribes to `inventory_balances`, but RLS hides that table from customers, so the events never arrive. A reload updates it.
5. **No sales-history / receipts list screen.** You find receipts through Returns lookup, the Item ledger or the GL.
6. **Return window and the Sunday pickup rule** are checked in the browser (`returns.js`, `shop.js`), not inside the database functions.
7. **Lot cure dates** (`lots.sellable_on`) are recorded and shown, but selling an uncured lot isn't blocked.
8. By design: **no edge functions** (all logic is in Postgres functions), and POs have **no draft or approval step** (they're created as ORDER_SENT).

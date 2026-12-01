import { h, table } from '../lib/ui.js';

const sec = (title, ...kids) => h('div', { class: 'card' }, h('h2', {}, title), ...kids);
const ul = items => h('ul', {}, items.map(i => h('li', { style: { margin: '4px 0' } }, i)));

export default async function about(root) {
  root.append(
    h('div', { class: 'shop-hero' }, h('h1', {}, 'About this system'),
      h('p', {}, 'Emblet Co. Mini-ERP — a working enterprise resource planning and MRP system for a fictional Utah candle & soap maker, built for GSCM 401 (Operations Management).')),
    h('div', { class: 'grid g2' },
      sec('AI tools used',
        ul(['Claude Code (Anthropic) — an AI coding agent used to design the data model, write the SQL (schema, transaction functions, reports, MRP, row-level security and the 14-month simulation seed), the JavaScript front end, the product mock-up illustrations and this documentation.',
            'The team reviewed, tested and directed the build, chose the “wow” feature, and is responsible for explaining the ERP / MRP concepts in the demo.'])),
      sec('Platform',
        ul(['Database: Supabase (PostgreSQL 15+) — all business logic lives in the database as PL/pgSQL functions.',
            'Authentication: Supabase Auth (email + password) with a profiles table holding each user\'s role (admin, manager, cashier, production, customer).',
            'Security: Row Level Security on every table. Customers can only read a cost-free catalogue view and their own orders; nobody writes business tables directly — writes go through role-checked functions.',
            'Realtime: Supabase Realtime (Postgres change feeds) on inventory balances, sales, orders, POs, production, returns and invoices, so every logged-in screen updates without refreshing.',
            'Hosting: GitHub Pages (static HTML + CSS + vanilla JavaScript ES modules, no build step).'])),
      sec('Presentation Hub (admin home)',
        ul(['Admins land on one page with every number the demo needs: ordering cost / holding cost settings, ROP, safety stock, lead-time demand and EOQ for every item, the supplier scorecard (on-time, lead time actual vs quoted, fill rate, amounts owed, due dates, Keep / Watch / Replace), months of sales history, and links to all 12 capabilities.',
            'Receipts print a scannable Code 128 barcode of the receipt number; scanning it at Returns & Exchanges opens that sale.'])),
      sec('Public storefront (no login)',
        ul(['Anyone can open the site and browse the shop, see live availability at the Provo storefront and Springville warehouse, check out as a guest for in-store pickup, and track an order with its number + email.',
            'Signed-out visitors use the anonymous (anon) key. That role can call only four functions from sql/05_public_storefront.sql: fn_public_catalog (cost-free products + availability), fn_public_store_info (locations, address, policy), place_guest_pickup_order and fn_public_order_status. It cannot read any table or view.',
            'Guest orders go through the same sales-order function as every other order (channel ONLINE_PICKUP), so they reserve demand for MRP and backorders, appear in Sales Orders and on the dashboard instantly, and are always priced retail. Validation, a honeypot field and a 5-open-orders-per-email limit protect against abuse.',
            'Guests can\'t use Realtime, so the public shop refreshes availability every 30 seconds and when the tab regains focus. Customer login still exists (My Orders, wholesale pricing); staff use the Staff login link.'])),
      sec('Libraries (CDN, pinned versions)',
        ul(['@supabase/supabase-js 2.57.4 — database, auth and realtime client',
            'Chart.js 4.4.1 — charts', 'JsBarcode 3.11.6 — Code 128 barcode labels and receipt barcodes',
            'html5-qrcode 2.3.8 — phone / laptop camera scanning (uses the native BarcodeDetector where available). USB scanners work because they type the code + Enter into any scan field.',
            'Google Fonts: Fraunces (headings) and Inter (text)'])),
      sec('Core design rules',
        ul(['Every number on screen is computed from stored data via SQL views / functions — no hard-coded totals.',
            'Every business transaction is one atomic Postgres function (RPC): post_sale, process_return, process_exchange, transfer_inventory, adjust_inventory, cycle_count, create_sales_order, fulfill_sales_order, create_purchase_order, receive_purchase_order, record_supplier_payment, issue_production_order, complete_production_order, run_mrp.',
            'A single append-only inventory ledger (inventory_transactions) is the source of truth; the balance table is maintained from it by trigger and can never go negative (v_ledger_reconciliation proves they match).',
            'A double-entry general ledger (gl_entries) records the financial side of every transaction; each journal is checked to balance before it commits.',
            'Weighted-average cost, updated on every receipt and every production completion. Finished-good cost = actual components issued ÷ good units, so scrap is absorbed into good units.',
            'History is generated by a day-by-day simulation that calls the same functions as the live app, with dates relative to today.']))),
    sec('Data model',
      table([{ key: 't', label: 'Table / view', fmt: r => h('code', {}, r.t) }, { key: 'd', label: 'Purpose' }], [
        { t: 'settings', d: 'Tax rate, ordering cost, holding %, service z, review period, rating thresholds' },
        { t: 'locations', d: 'WKS Workshop – Orem, WHS Warehouse – Springville, STR Storefront – Provo, QAH QA Hold (not sellable)' },
        { t: 'profiles', d: 'One row per login with role and default location' },
        { t: 'items', d: 'SKU, type (raw / finished / kit / resale), UoM, barcode, std & weighted-avg cost, price, lead time, supplier, policy' },
        { t: 'bom_lines', d: 'Bills of material (parent → component, qty per). Gift sets → finished goods → raw = multi-level' },
        { t: 'suppliers, supplier_items', d: 'Supplier master (lead time, terms) and the items / costs each supplies' },
        { t: 'customers', d: 'Retail and wholesale customers (some linked to logins)' },
        { t: 'inventory_transactions', d: 'THE ledger: item, location, qty change, unit cost, type, reason code, reference, user, time' },
        { t: 'inventory_balances', d: 'On hand by item × location, maintained from the ledger' },
        { t: 'sales, sale_lines, payments', d: 'POS receipts and sales-order invoices with discounts, tax, COGS at the cost of the day' },
        { t: 'returns, return_lines, exchanges', d: 'Refunds / exchanges with reason codes and disposition (restock, QA hold, scrap)' },
        { t: 'sales_orders, so_lines', d: 'Wholesale, phone and web pickup orders with partial fulfillment / backorders' },
        { t: 'purchase_orders, po_lines, po_receipts, receipt_lines', d: 'POs, expected dates, receipts with days early / late' },
        { t: 'ap_invoices, ap_payments, ar_invoices, ar_payments', d: 'Payables (terms, due dates, discounts) and wholesale receivables' },
        { t: 'production_orders, lots', d: 'Planned / actual times, qty started / good / scrap, reason, actual vs standard cost, lot numbers' },
        { t: 'gl_accounts, gl_entries', d: 'Chart of accounts and double-entry journal lines' },
        { t: 'mrp_runs, mrp_lines, mrp_pegging', d: 'Time-phased MRP records and the demand that created each requirement' },
        { t: 'v_catalog', d: 'Customer-safe product view (no costs) with availability by location' },
        { t: 'fn_public_catalog, fn_public_store_info, place_guest_pickup_order, fn_public_order_status', d: 'The only things an anonymous (signed-out) visitor can call: public catalogue, store info, guest pickup checkout, order tracking' },
        { t: 'v_supplier_scorecard, v_inventory_valuation, v_ledger_reconciliation', d: 'Live reporting views' },
        { t: 'fn_reorder_metrics, fn_pnl, fn_turnover, fn_production_metrics, fn_forecast, fn_backorders …', d: 'Report functions — recalculate on every call' },
      ])),
    sec('Key formulas',
      h('div', { class: 'formula' }, `Reorder point = average daily usage × lead time + safety stock
Safety stock = z × σ(daily demand) × √lead time
EOQ = √(2 × annual demand × ordering cost ÷ (holding % × unit cost))
MRP: projected on hand(t) = POH(t−1) + scheduled receipts(t) − gross requirements(t); if negative → planned order (lot-for-lot or EOQ), released lead-time earlier and exploded to components
Supplier score = 40% on-time + 30% fill rate + 30% lead-time accuracy
Inventory turnover = COGS ÷ average inventory value; days on hand = average inventory ÷ daily COGS
First-pass yield = good ÷ started; throughput = good units ÷ production hours`)));
}

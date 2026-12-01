// Presentation hub: one page with everything the class demo needs (admin's home page; managers can open it too).
// Every number is live: reorder rules from fn_reorder_metrics, scorecard from v_supplier_scorecard,
// history from fn_sales_summary, settings from the settings row.
import { sb, q, rpc, getSettings } from '../lib/db.js';
import { h, table, badge, money, qty, fmtDate, isoDate, addDays, chart, kpi, run } from '../lib/ui.js';
import { onChange } from '../lib/realtime.js';

const pct = v => v == null ? '—' : Number(v).toFixed(1) + '%';
const n = (v, d = 1) => v == null ? '—' : Number(v).toLocaleString('en-US', { maximumFractionDigits: d });

// the 12 required capabilities, in a sensible demo order
const CAPS = [
  ['1', 'Point of Sale', 'pos', 'Multi-item sale, discount, tax, receipt with barcode'],
  ['2', 'Inventory', 'inventory', '4 locations, transfers, adjustments, cycle counts, item ledger'],
  ['3', 'Barcodes', 'labels', 'Print Code 128 labels; scan at POS, receiving, returns'],
  ['4', 'Sales Orders', 'orders', 'Placed → partial → fulfilled, backorders, est. dates'],
  ['5', 'Returns & Exchanges', 'returns', 'Reason codes, restock / QA hold / scrap'],
  ['6', 'Production', 'production', 'Issue, complete, scrap, rolled-up cost, report'],
  ['7', 'Purchasing & Suppliers', 'suppliers', 'POs, receiving, A/P, scorecard'],
  ['8', 'MRP', 'mrp', '4-week grid, pegging, convert planned orders'],
  ['9', 'Financials', 'financials', 'P&L, valuation, turnover, GL'],
  ['10', 'Reports', 'reports', 'Sales, top sellers, returns, supplier performance'],
  ['11', 'Customer Portal', 'orders', 'Shop: open the site in a private window (no login). Pickup orders land here.'],
  ['12', 'Multi-user / Realtime', 'dashboard', 'Dashboard updates live when anyone sells'],
];

export default async function present(root, ctx) {
  const body = h('div');
  root.append(
    h('div', { class: 'shop-hero' }, h('h1', {}, 'Presentation hub'),
      h('p', {}, 'Everything for the demo on one page, all calculated live: inventory ordering rules (ROP, safety stock, EOQ, lead time), the settings behind them, sales history, and the supplier scorecard. Jump to any capability below.')),
    body);

  async function load() {
    const today = isoDate();
    const [s, rop, sc, hist, first, kp] = await Promise.all([
      getSettings(true),
      rpc('fn_reorder_metrics'),
      q(sb.from('v_supplier_scorecard').select('*').order('overall_score', { ascending: false })),
      rpc('fn_sales_summary', { p_from: addDays(today, -430), p_to: today, p_grain: 'month' }),
      q(sb.from('sales').select('sale_at').order('id').limit(1)),
      rpc('fn_dashboard_kpis'),
    ]);
    // ---- monthly history
    const byMonth = {};
    for (const r of hist) byMonth[r.bucket] = (byMonth[r.bucket] || 0) + Number(r.net_sales);
    const months = Object.keys(byMonth).sort();
    const firstSale = first[0]?.sale_at?.slice(0, 10);
    const monthsOfHistory = firstSale ? Math.floor((new Date(today) - new Date(firstSale)) / (30.44 * 864e5)) : 0;
    const totalSales = months.reduce((t, m) => t + byMonth[m], 0);
    // ---- reorder rows: what needs action first, then the rest
    const order = { BELOW_ROP: 0, REVIEW: 1, OK: 2 };
    const rows = [...rop].sort((a, b) => order[a.status] - order[b.status] || a.sku.localeCompare(b.sku));
    let showAll = false;
    const ropBox = h('div');
    const drawRop = () => ropBox.replaceChildren(
      table([
        { key: 'sku', label: 'Item · supplier', fmt: r => h('div', {}, h('b', {}, r.name), h('div', { class: 'muted' }, `${r.sku} · ${r.supplier_name || 'made in-house'}`)) },
        { key: 'avg_daily', label: 'Daily use d', num: true, fmt: r => n(r.avg_daily, 2) },
        { key: 'sd_daily', label: 'σ', num: true, fmt: r => n(r.sd_daily, 2) },
        { key: 'lead_time_days', label: 'Lead L (d)', num: true },
        { key: 'ltd', label: 'LT demand d×L', num: true, fmt: r => n(r.avg_daily * r.lead_time_days, 1) },
        { key: 'safety_stock', label: 'Safety', num: true, fmt: r => n(r.safety_stock, 1) },
        { key: 'rop', label: 'ROP', num: true, fmt: r => h('b', {}, n(r.rop, 1)) },
        { key: 'eoq', label: 'EOQ', num: true, fmt: r => h('b', {}, n(r.eoq, 0)) },
        { key: 'on_hand', label: 'On hand', num: true, fmt: r => qty(r.on_hand) },
        { key: 'on_order', label: 'On order', num: true, fmt: r => qty(r.on_order) },
        { key: 'status', label: 'Status', fmt: r => badge(r.status) },
        { key: 'suggested_qty', label: 'Order qty', num: true, fmt: r => Number(r.suggested_qty) ? qty(r.suggested_qty) : '—' },
        { key: 'order_by', label: 'Order by', fmt: r => r.order_by ? h('span', { style: { color: r.order_by <= today ? 'var(--red)' : '' } }, fmtDate(r.order_by)) : '—' },
      ], showAll ? rows : rows.filter(r => r.status !== 'OK').concat(rows.filter(r => r.status === 'OK').slice(0, 3))),
      h('div', { class: 'row', style: { marginTop: '8px' } }, h('span', { class: 'muted' }, `${rows.length} items · ${rows.filter(r => r.status === 'BELOW_ROP').length} below reorder point · ${rows.filter(r => r.status === 'REVIEW').length} to review soon`),
        h('div', { class: 'sp' }), h('button', { class: 'sm', onclick: () => { showAll = !showAll; drawRop(); } }, showAll ? 'Show only items needing action' : `Show all ${rows.length} items`),
        h('a', { class: 'btn sm', href: '#/reorder' }, 'Open Reorder Review → create POs')));
    drawRop();
    // worked example: the first item that needs action
    const ex = rows.find(r => r.status !== 'OK' && r.supplier_name) || rows[0];
    const H = ex ? ex.holding_pct * ex.unit_cost : 0;
    const cv = h('canvas', { height: 70 });
    body.replaceChildren(
      h('div', { class: 'kpis' },
        kpi('Sales history', `${monthsOfHistory} months`, `since ${fmtDate(firstSale)} · ${money(totalSales)} net sales`),
        kpi('Items below reorder point', kp.below_rop, `${kp.review_soon} more due within the review period`, kp.below_rop ? 'bad' : ''),
        kpi('Open purchase orders', kp.open_pos, `${kp.late_pos} past expected date`),
        kpi('Owed to suppliers', money(kp.ap_open), `${kp.past_due_invoices} past-due invoices · ${money(kp.past_due_amount)}`, kp.past_due_invoices ? 'bad' : '')),

      h('div', { class: 'card' }, h('div', { class: 'card-h' }, h('h2', {}, '1 · Inventory ordering rules'), h('span', { class: 'spacer' }), h('a', { class: 'btn sm', href: '#/settings' }, 'Edit settings')),
        h('div', { class: 'row wrap', style: { gap: '8px', marginBottom: '10px' } },
          chip('Ordering cost (S)', money(s.ordering_cost) + ' per order'), chip('Holding cost (H)', pct(s.holding_cost_pct * 100) + ' of unit cost / yr'),
          chip('Service level z', n(s.service_z, 2)), chip('Review period', s.review_period_days + ' days'), chip('Usage history window', s.usage_window_days + ' days of sales')),
        h('div', { class: 'formula' }, `Average daily use d = units used per day over the last ${s.usage_window_days} days of sales history (components include what went into products sold, through the BOM)
Lead-time demand = d × L        Safety stock = z × σ(daily use) × √L        Reorder point = d × L + safety stock
EOQ = √(2 × D × S ÷ H)   with D = d × 365, S = ordering cost, H = holding % × unit cost
Periodic review: every ${s.review_period_days} days the manager reviews items at or near the reorder point → Below ROP / Review soon → create POs`),
        ex ? h('div', { class: 'callout', style: { margin: '10px 0' } }, h('b', {}, `Worked example: ${ex.name} (${ex.sku}). `),
          `d = ${n(ex.avg_daily, 3)}/day, σ = ${n(ex.sd_daily, 3)}, L = ${ex.lead_time_days} days → lead-time demand ${n(ex.avg_daily * ex.lead_time_days, 2)}; `,
          `safety stock = ${n(s.service_z, 2)} × ${n(ex.sd_daily, 3)} × √${ex.lead_time_days} = ${n(ex.safety_stock, 2)}; ROP = ${n(ex.rop, 2)}. `,
          `EOQ = √(2 × ${n(ex.annual_demand, 1)} × ${money(ex.ordering_cost)} ÷ ${money(H)}) = ${n(ex.eoq, 0)}. `,
          `On hand ${qty(ex.on_hand)}, on order ${qty(ex.on_order)} → ${ex.status === 'BELOW_ROP' ? 'below the reorder point' : ex.status === 'REVIEW' ? 'review soon' : 'OK'}${Number(ex.suggested_qty) ? `, suggested order ${qty(ex.suggested_qty)}` : ''}.`) : null,
        ropBox),

      h('div', { class: 'card' }, h('div', { class: 'card-h' }, h('h2', {}, '2 · Supplier scorecard (from purchase-order history)'), h('span', { class: 'spacer' }), h('a', { class: 'btn sm', href: '#/suppliers' }, 'Full scorecard')),
        h('p', { class: 'muted' }, `Overall = 40% on-time + 30% fill rate + 30% lead-time accuracy. Keep ≥ ${sc[0]?.score_keep_min ?? 90}, Watch ≥ ${sc[0]?.score_watch_min ?? 75}, otherwise Replace.`),
        table([
          { key: 'name', label: 'Supplier', fmt: r => h('div', {}, h('b', {}, r.name), h('div', { class: 'muted' }, r.payment_terms)) },
          { key: 'pos_received', label: 'POs received', num: true },
          { key: 'on_time_pct', label: 'On-time', num: true, fmt: r => pct(r.on_time_pct) },
          { key: 'lt', label: 'Lead time actual vs quoted', num: true, fmt: r => `${n(r.avg_actual_lead, 1)} vs ${r.quoted_lead_days} d` },
          { key: 'fill_rate_pct', label: 'Fill rate', num: true, fmt: r => pct(r.fill_rate_pct) },
          { key: 'owed', label: 'Owed', num: true, fmt: r => money(r.amount_owed) },
          { key: 'next_due_date', label: 'Next due', fmt: r => fmtDate(r.next_due_date) },
          { key: 'pd', label: 'Past due', fmt: r => r.past_due_invoices ? badge('BELOW_ROP', `${r.past_due_invoices} · ${money(r.past_due_amount)}`) : badge('OK', 'none') },
          { key: 'overall_score', label: 'Score', num: true, fmt: r => h('b', {}, n(r.overall_score, 1)) },
          { key: 'rating', label: 'Rating', fmt: r => badge(r.rating) },
        ], sc)),

      h('div', { class: 'card' }, h('div', { class: 'card-h' }, h('h2', {}, `3 · Sales history (${monthsOfHistory} months, generated at setup)`), h('span', { class: 'spacer' }), h('a', { class: 'btn sm', href: '#/reports' }, 'Reports')),
        h('p', { class: 'muted' }, 'Created by a day-by-day simulation (sql/04_seed.sql) that posts every sale, return, receipt and production run through the same functions as the app. This history is what average daily use, EOQ and the scorecard are calculated from.'),
        cv),

      h('div', { class: 'card' }, h('h2', {}, '4 · Jump to each capability'),
        h('div', { class: 'cap-grid' }, ...CAPS.map(([no, t, path, d]) => h('a', { class: 'cap', href: '#/' + path }, h('span', { class: 'cap-no' }, no), h('b', {}, t), h('span', {}, d))))));
    chart(cv, { type: 'bar', data: { labels: months.map(m => new Date(m + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', year: '2-digit' })),
      datasets: [{ label: 'Net sales', data: months.map(m => Math.round(byMonth[m])), backgroundColor: '#9CAF88' }] },
      options: { plugins: { legend: { display: false } }, scales: { y: { ticks: { callback: v => '$' + v.toLocaleString() } } } } });
  }
  await load();
  return onChange(['settings', 'purchase_orders', 'ap_invoices', 'inventory_balances'], () => load().catch(() => {}), 1500);
}

function chip(k, v) { return h('span', { class: 'chip' }, h('span', { class: 'muted' }, k + ': '), h('b', {}, v)); }

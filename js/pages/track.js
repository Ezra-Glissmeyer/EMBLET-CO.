// Track an Order: anyone (signed in or not) enters order number + email and sees that one order's status.
import { rpc } from '../lib/db.js';
import { h, money, qty, fmtDate, badge, run } from '../lib/ui.js';

const LABEL = { ORDER_PLACED: 'Order placed — we\'re getting it ready', PARTIALLY_FULFILLED: 'Partly ready — the rest is on the way',
  FULFILLED: 'Picked up', CLOSED: 'Complete', CANCELLED: 'Cancelled' };

export default async function track(root, ctx) {
  const order = h('input', { placeholder: 'SO-00123', autocomplete: 'off', autocapitalize: 'characters', value: ctx.params?.get('order') || '', required: true });
  const email = h('input', { type: 'email', placeholder: 'The email you ordered with', autocomplete: 'email', required: true });
  const out = h('div');
  const btn = h('button', { class: 'primary', type: 'submit' }, 'Find my order');
  const form = h('form', { class: 'card track-form', onsubmit: e => { e.preventDefault(); run(btn, find); } },
    h('h1', {}, 'Track an order'),
    h('p', { class: 'muted' }, 'Enter the order number from your confirmation and the email you used at checkout.'),
    h('div', { class: 'fields' }, h('div', { class: 'field' }, h('label', {}, 'Order number'), order), h('div', { class: 'field' }, h('label', {}, 'Email'), email)),
    h('div', { class: 'row end' }, btn));
  async function find() {
    out.replaceChildren();
    if (!order.value.trim() || !email.value.trim()) throw new Error('Enter both the order number and the email.');
    let o;
    try { o = await rpc('fn_public_order_status', { p_so_no: order.value.trim(), p_email: email.value.trim() }); }
    catch (e) { out.replaceChildren(h('div', { class: 'callout bad' }, e.message || 'Order not found.')); return; }
    const total = o.lines.reduce((s, l) => s + l.qty_ordered * l.unit_price, 0);
    out.replaceChildren(h('div', { class: 'card' },
      h('div', { class: 'card-h' }, h('h2', {}, o.so_no), badge(o.status, LABEL[o.status] || o.status)),
      h('p', {}, `${o.channel === 'ONLINE_PICKUP' ? 'Pickup' : 'Order'} at ${o.location_name} · ${fmtDate(o.requested_date)} · ordered ${fmtDate(o.order_date)}`),
      ...o.lines.map(l => h('div', { class: 'row bag-line' }, h('span', { class: 'sp' }, l.name),
        h('span', { class: 'muted' }, Number(l.qty_fulfilled) > 0 ? `${qty(l.qty_fulfilled)} of ${qty(l.qty_ordered)} ready / picked up` : `${qty(l.qty_ordered)} ordered`),
        h('span', { class: 'bag-amt' }, money(l.qty_ordered * l.unit_price)))),
      h('div', { class: 'row end', style: { marginTop: '8px' } }, h('b', {}, 'Total before tax ' + money(total)))));
  }
  root.append(h('div', { class: 'narrow' }, form, out));
  if (order.value) setTimeout(() => email.focus(), 50);
}

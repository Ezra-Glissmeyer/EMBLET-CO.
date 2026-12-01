import { sb, q, rpc, getLocations, getSettings } from '../lib/db.js';
import { h, money, toast, run, select, field, isoDate, addDays, empty, locName, modal, fmtDate } from '../lib/ui.js';
import { productImg } from '../lib/images.js';
import { onChange } from '../lib/realtime.js';

const ORDER = ['candle_8oz', 'mini_tin', 'soap', 'gift_set', 'accessory'];
const byCat = (a, b) => ORDER.indexOf(a.category) - ORDER.indexOf(b.category) || a.name.localeCompare(b.name);
const isSunday = d => new Date(d + 'T12:00:00').getDay() === 0;
const CATS = [['', 'Everything'], ['candle_8oz', '8 oz Candles'], ['mini_tin', 'Mini Tins'], ['soap', 'Soap Bars'], ['gift_set', 'Gift Sets'], ['accessory', 'Accessories']];

export default async function shop(root, ctx) {
  const guest = ctx.role === 'public';   // signed-out visitor on the public storefront
  const [allLocs, settings, me] = guest ? [ctx.info.locations, null, null]
    : await Promise.all([getLocations(), getSettings(), q(sb.from('customers').select('id, name, customer_type, terms_days').maybeSingle())]);
  const locs = allLocs.filter(l => (l.sellable ?? true) && l.code !== 'WKS' && l.code !== 'QAH');
  const wholesale = me?.customer_type === 'wholesale';
  // wholesale accounts are charged the wholesale price (Settings) and pay on account, tax-exempt — show them that price
  const unit = p => wholesale ? Math.round(p.price * settings.wholesale_price_pct * 100) / 100 : Number(p.price);
  let products = [], cat = ctx.params?.get('cat') || '', fam = '';
  const cart = new Map();
  const grid = h('div', { class: 'shop-grid' });
  const cartBtn = h('button', { class: 'primary', onclick: () => checkout() });
  const catSel = select(CATS, cat, { onchange: e => { cat = e.target.value; draw(); } });
  const famSel = select([['', 'All scent families'], ['woodsy', 'Woodsy'], ['sweet', 'Sweet'], ['fresh', 'Fresh'], ['citrus', 'Citrus'], ['floral', 'Floral']], fam, { onchange: e => { fam = e.target.value; draw(); } });
  const lead = h('p', {}, 'Hand-poured soy & beeswax candles and small-batch soap. Order online and pick up at our Provo storefront or the Springville warehouse — we\'ll have it wrapped and waiting.');
  root.append(
    h('div', { class: 'shop-hero' + (guest ? ' big' : '') }, h('h1', {}, cat === 'gift_set' ? 'Gift sets, wrapped and ready' : 'Cozy goods, poured in Utah County'), lead,
      guest ? h('div', { class: 'row hero-cta' }, h('a', { class: 'btn tan', href: '#shop-grid', onclick: e => { e.preventDefault(); grid.scrollIntoView({ behavior: 'smooth' }); } }, 'Shop the collection'),
        h('a', { class: 'btn ghost', href: '#/visit' }, 'Visit the Provo shop'), h('span', { class: 'hero-note' }, 'No account needed: check out as a guest and pay at pickup.')) : null),
    wholesale ? h('div', { class: 'callout', style: { marginBottom: '12px' } }, `Signed in as ${me.name} (wholesale account): prices shown are your wholesale prices (${Math.round(settings.wholesale_price_pct * 100)}% of retail). Orders are invoiced to your account on Net ${me.terms_days || settings.wholesale_terms_days} terms, tax-exempt for resale.`) : null,
    h('div', { class: 'row', style: { marginBottom: '14px' } }, catSel, famSel, h('div', { class: 'sp' }), cartBtn), grid);

  const updCart = () => { const n = [...cart.values()].reduce((s, c) => s + c.qty, 0); cartBtn.textContent = `🛍️ Pickup bag (${n})`; cartBtn.disabled = !n; };
  async function load() { products = (guest ? await rpc('fn_public_catalog') : await q(sb.from('v_catalog').select('*'))).sort(byCat); draw(); }
  function draw() {
    const list = products.filter(p => (!cat || p.category === cat) && (!fam || p.scent_family === fam));
    grid.replaceChildren(...(list.length ? list.map(p => {
      const avail = p.availability || {}, total = Object.values(avail).reduce((a, b) => a + b, 0);
      return h('div', { class: 'shop-card' }, productImg(p),
        h('div', { class: 'body' }, h('b', { style: { fontFamily: 'var(--serif)', fontSize: '1.05rem' } }, p.name),
          p.scent_notes ? h('div', { class: 'notes' }, p.scent_notes) : null, h('div', { class: 'desc' }, p.description),
          h('div', { class: 'avail' }, total ? locs.map(l => `${avail[l.code] || 0} at ${l.name.split(' – ')[0]}`).join(' · ') : 'Out of stock — we\'re pouring more!'),
          h('div', { class: 'row' }, h('span', { class: 'price' }, money(unit(p))), wholesale ? h('span', { class: 'muted', style: { textDecoration: 'line-through' } }, money(p.price)) : null, h('div', { class: 'sp' }),
            h('button', { class: 'tan', disabled: !total, onclick: () => { const c = cart.get(p.id) || { p, qty: 0 }; c.qty++; cart.set(p.id, c); updCart(); toast(`Added ${p.name}`); } }, 'Add'))));
    }) : [empty('Nothing in this category right now.')]));
  }
  function checkout() {
    if (guest) return guestCheckout();
    const loc = select(locs.map(l => [l.code, l.name]), 'STR');
    let firstDay = addDays(isoDate(), 1); if (isSunday(firstDay)) firstDay = addDays(firstDay, 1);
    const date = h('input', { type: 'date', value: firstDay, min: isoDate() });
    const notes = h('input', { placeholder: 'Gift wrap? Anything we should know?' });
    const box = h('div');
    const draw2 = () => {
      const total = [...cart.values()].reduce((s, c) => s + c.qty * unit(c.p), 0);
      box.replaceChildren(...[...cart.values()].map(c => {
        const have = c.p.availability?.[loc.value] || 0;
        return h('div', { class: 'row', style: { borderBottom: '1px solid var(--line-2)', padding: '6px 0' } }, h('span', { class: 'sp' }, c.p.name, have < c.qty ? h('div', { class: 'hint', style: { color: 'var(--amber)' } }, `Only ${have} at ${locName(loc.value)} today — we'll have the rest ready by your pickup date.`) : null),
          h('input', { type: 'number', min: 0, value: c.qty, class: 'inline-in', onchange: e => { c.qty = Number(e.target.value); if (!c.qty) cart.delete(c.p.id); updCart(); draw2(); } }), h('span', { style: { width: '70px', textAlign: 'right' } }, money(c.qty * unit(c.p))));
      }), h('div', { style: { textAlign: 'right', marginTop: '8px' } }, h('b', {}, 'Estimated total ' + money(total)), h('div', { class: 'hint' }, wholesale ? `Invoiced to your account, Net ${me.terms_days || settings.wholesale_terms_days}. No sales tax (resale).` : 'Plus Utah sales tax. Pay at pickup.')));
    };
    loc.addEventListener('change', draw2); draw2();
    modal({ title: 'Order for pickup', body: h('div', {}, h('div', { class: 'fields' }, field('Pickup location', loc), field('Pickup date', date)), field('Notes', notes), box),
      actions: [{ label: 'Keep shopping' }, { label: 'Place pickup order', class: 'primary', onClick: async () => {
        const lines = [...cart.values()].filter(c => c.qty > 0).map(c => ({ item_id: c.p.id, qty: c.qty }));
        if (!lines.length) throw new Error('Your bag is empty.');
        if (!date.value || date.value < isoDate()) throw new Error('Choose a pickup date from today on.');
        if (loc.value === 'STR' && isSunday(date.value)) throw new Error(`${locName('STR')} is closed on Sundays — please pick another day.`);
        const r = await rpc('create_sales_order', { p_customer_id: null, p_location: loc.value, p_requested_date: date.value, p_lines: lines, p_notes: notes.value || 'Website pickup order' });
        cart.clear(); updCart(); toast(`Thanks! Order ${r.so_no} placed — see My Orders.`); ctx.go('myorders'); return true; } }] });
  }
  // ---------------------------------------------------------------- guest checkout (no login)
  function guestCheckout() {
    const name = h('input', { autocomplete: 'name', required: true, maxlength: 100, placeholder: 'First and last name' });
    const email = h('input', { type: 'email', autocomplete: 'email', required: true, maxlength: 200, placeholder: 'you@example.com' });
    const phone = h('input', { type: 'tel', autocomplete: 'tel', maxlength: 40, placeholder: '(801) 555-0100' });
    const loc = select(locs.map(l => [l.code, l.name]), locs.some(l => l.code === 'STR') ? 'STR' : locs[0]?.code);
    let firstDay = addDays(isoDate(), 1); if (isSunday(firstDay)) firstDay = addDays(firstDay, 1);
    const date = h('input', { type: 'date', value: firstDay, min: isoDate(), max: addDays(isoDate(), 60) });
    const notes = h('input', { maxlength: 500, placeholder: 'Gift wrap? Anything we should know?' });
    // honeypot: hidden from people (and from screen readers), but bots fill every field
    const website = h('input', { name: 'website', type: 'text', tabindex: '-1', autocomplete: 'off' });
    const box = h('div');
    const draw2 = () => {
      const total = [...cart.values()].reduce((s, c) => s + c.qty * unit(c.p), 0);
      box.replaceChildren(...[...cart.values()].map(c => {
        const have = c.p.availability?.[loc.value] || 0;
        return h('div', { class: 'row bag-line' }, h('span', { class: 'sp' }, c.p.name, have < c.qty ? h('div', { class: 'hint', style: { color: 'var(--amber)' } }, `Only ${have} at ${locName(loc.value)} today — we'll have the rest ready by your pickup date.`) : null),
          h('input', { type: 'number', min: 0, max: 50, step: 1, value: c.qty, class: 'inline-in', onchange: e => { c.qty = Math.max(0, Math.min(50, Math.floor(Number(e.target.value) || 0))); if (!c.qty) cart.delete(c.p.id); updCart(); draw2(); } }), h('span', { class: 'bag-amt' }, money(c.qty * unit(c.p))));
      }), h('div', { style: { textAlign: 'right', marginTop: '8px' } }, h('b', {}, 'Estimated total ' + money(total)), h('div', { class: 'hint' }, 'Plus Utah sales tax. Pay at pickup — no card needed now.')));
    };
    loc.addEventListener('change', draw2); draw2();
    modal({ title: 'Check out as a guest', body: h('div', {},
      h('p', { class: 'muted' }, 'Reserve your items for in-store pickup. Pay when you pick up; save your order number to track it. Already have an account? ', h('a', { href: '#/login' }, 'Sign in')),
      h('div', { class: 'fields' }, field('Name', name), field('Email', email), field('Phone (optional)', phone)),
      h('div', { class: 'fields' }, field('Pickup location', loc), field('Pickup date', date)), field('Notes', notes),
      h('div', { class: 'hp', 'aria-hidden': 'true' }, h('label', {}, 'Website', website)), box),
      actions: [{ label: 'Keep shopping' }, { label: 'Place pickup order', class: 'primary', onClick: async () => {
        const lines = [...cart.values()].filter(c => c.qty > 0).map(c => ({ item_id: c.p.id, qty: c.qty }));
        if (!lines.length) throw new Error('Your bag is empty.');
        if (name.value.trim().length < 2) throw new Error('Please enter your name.');
        if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(email.value.trim())) throw new Error('Please enter a valid email address.');
        if (!date.value || date.value < isoDate()) throw new Error('Choose a pickup date from today on.');
        if (loc.value === 'STR' && isSunday(date.value)) throw new Error(`${locName('STR')} is closed on Sundays — please pick another day.`);
        const r = await rpc('place_guest_pickup_order', { p_name: name.value.trim(), p_email: email.value.trim(), p_phone: phone.value.trim(),
          p_location: loc.value, p_requested_date: date.value, p_lines: lines, p_notes: notes.value.trim(), p_website: website.value });
        cart.clear(); updCart(); confirmation(r); return true; } }] });
    setTimeout(() => name.focus(), 50);
  }
  function confirmation(r) {
    if (!r?.so_no) { root.replaceChildren(h('div', { class: 'card thanks' }, h('h1', {}, 'Thank you!'), h('p', {}, r?.message || 'We received your request.'))); window.scrollTo(0, 0); return; }
    root.replaceChildren(h('div', { class: 'card thanks' },
      h('div', { class: 'thanks-ic' }, '✓'), h('h1', {}, `Thanks, ${r.name.split(' ')[0]}! Your order is in.`),
      h('p', { class: 'big-no' }, 'Order number ', h('b', {}, r.so_no)),
      h('p', {}, `Pick up at ${r.location_name} on ${fmtDate(r.requested_date)}. ${r.message}`),
      h('div', { class: 'thanks-lines' }, ...r.lines.map(l => h('div', { class: 'row' }, h('span', { class: 'sp' }, `${Number(l.qty)} × ${l.name}`), h('span', {}, money(l.qty * l.unit_price)))),
        h('div', { class: 'row' }, h('b', { class: 'sp' }, 'Estimated total (before tax)'), h('b', {}, money(r.subtotal)))),
      h('p', { class: 'muted' }, `Save your order number. You can check its status any time with it and ${r.email}.`),
      h('div', { class: 'row' }, h('a', { class: 'btn primary', href: `#/track?order=${encodeURIComponent(r.so_no)}` }, 'Track this order'), h('a', { class: 'btn', href: '#/shop' }, 'Keep shopping'))));
    window.scrollTo(0, 0);
  }

  updCart(); await load();
  if (guest) {
    // anonymous visitors can't subscribe to Realtime on our tables, so refresh availability every 30 s and when the tab comes back
    const refresh = () => { if (document.visibilityState === 'visible' && root.isConnected) load().catch(() => {}); };
    const timer = setInterval(refresh, 30000);
    window.addEventListener('focus', refresh); document.addEventListener('visibilitychange', refresh);
    return () => { clearInterval(timer); window.removeEventListener('focus', refresh); document.removeEventListener('visibilitychange', refresh); };
  }
  return onChange(['inventory_balances', 'items'], () => load().catch(() => {}), 1000);
}

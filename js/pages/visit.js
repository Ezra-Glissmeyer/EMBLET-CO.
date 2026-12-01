// Visit Us: locations, hours and policies (public info only).
import { rpc } from '../lib/db.js';
import { h } from '../lib/ui.js';
import { HOURS } from '../public/site.js';

export default async function visit(root, ctx) {
  const inf = ctx.info || await rpc('fn_public_store_info');
  root.append(h('div', { class: 'narrow' },
    h('h1', {}, 'Visit us'),
    h('p', { class: 'muted' }, 'Everything is poured at our Orem workshop. Shop in person in Provo, or order online and pick up at either location.'),
    h('div', { class: 'grid g2' }, ...HOURS.map(([n, a, b]) => h('div', { class: 'card' }, h('h2', {}, n), h('p', {}, a), h('p', { class: 'muted' }, b),
      n.startsWith('Storefront') ? h('p', {}, inf.address, h('br'), inf.phone) : h('p', {}, 'Springville, Utah · pickup orders only')))),
    h('div', { class: 'card', style: { marginTop: '16px' } }, h('h2', {}, 'Pickup orders'),
      h('p', {}, 'Order online any time, no account needed. Choose a pickup location and date (the Provo storefront is closed Sundays) and pay when you pick up. We\'ll hold your order for you.'),
      h('div', { class: 'row' }, h('a', { class: 'btn primary', href: '#/shop' }, 'Start shopping'), h('a', { class: 'btn', href: '#/track' }, 'Track an order'))),
    h('div', { class: 'card', style: { marginTop: '16px' } }, h('h2', {}, 'Returns'), h('p', {}, inf.return_policy))));
}

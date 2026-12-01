// Public storefront layout (no login): branded header + nav, page content, footer.
// The pages inside it (shop, track, visit) are the same modules signed-in customers use;
// they receive ctx.role === 'public' and ctx.info (public store info from fn_public_store_info).
import { rpc } from '../lib/db.js';
import { h } from '../lib/ui.js';

let info = null;
/** public store info: company name/address/phone/return policy + pickup locations (cached) */
export async function storeInfo() {
  if (!info) info = await rpc('fn_public_store_info');
  if (!info) throw new Error('Store info is missing.');
  return info;
}

// Store hours are not stored in the database; edit them here.
export const HOURS = [
  ['Storefront – Provo', 'Mon–Sat 10 am – 7 pm', 'Closed Sunday'],
  ['Warehouse – Springville', 'Pickups Mon–Sat 9 am – 5 pm', 'Order ahead online'],
];

const LINKS = [['shop', 'Shop'], ['shop?cat=gift_set', 'Gift Sets'], ['visit', 'Visit Us'], ['track', 'Track an Order']];

/** builds (once) and returns the public layout; setActive(hashPath) highlights the current nav link */
export function publicShell(app, inf) {
  const existing = app.querySelector('.site');
  if (existing) return existing._api;
  const nav = h('nav', { class: 'site-nav', 'aria-label': 'Store' },
    ...LINKS.map(([href, label]) => h('a', { href: '#/' + href, dataset: { href } }, label)));
  const header = h('header', { class: 'site-head' },
    h('a', { class: 'site-brand', href: '#/shop' }, h('img', { src: 'assets/logo-mark.svg', alt: '', width: 40, height: 40 }),
      h('span', {}, h('b', {}, inf.company_name || 'Emblet Co.'), h('small', {}, inf.tagline || 'Hand-poured in Utah'))),
    h('button', { class: 'site-menu', 'aria-label': 'Menu', onclick: () => header.classList.toggle('open') }, '☰'),
    nav,
    h('a', { class: 'btn site-signin', href: '#/login' }, 'Sign in'));
  nav.addEventListener('click', () => header.classList.remove('open'));
  const content = h('main', { class: 'site-main', id: 'content' });
  const footer = h('footer', { class: 'site-foot' },
    h('div', { class: 'site-foot-in' },
      h('div', {}, h('div', { class: 'row' }, h('img', { src: 'assets/logo-mark.svg', alt: '', width: 32, height: 32 }), h('b', { class: 'serif' }, inf.company_name || 'Emblet Co.')),
        h('p', {}, 'Hand-poured soy & beeswax candles and small-batch soap, made in Orem and sold in Provo.'),
        h('p', {}, inf.address || '', h('br'), inf.phone || '')),
      h('div', {}, h('h4', {}, 'Hours'), ...HOURS.map(([n, a, b]) => h('p', {}, h('b', {}, n), h('br'), a, h('br'), h('span', { class: 'muted-l' }, b)))),
      h('div', {}, h('h4', {}, 'Pick up at'), ...(inf.locations || []).map(l => h('p', {}, l.name)),
        h('h4', {}, 'Help'), h('p', {}, h('a', { href: '#/track' }, 'Track an order'), h('br'), h('a', { href: '#/visit' }, 'Returns & visiting'))),
    ),
    h('div', { class: 'site-foot-bar' }, h('span', {}, `© ${new Date().getFullYear()} ${inf.company_name || 'Emblet Co.'} · Utah County`),
      h('a', { href: '#/login', class: 'staff-link' }, 'Staff login')));
  const site = h('div', { class: 'site' }, header, content, footer);
  app.className = 'public';
  app.replaceChildren(site);
  const api = {
    content,
    setActive(path, params) {
      const key = path === 'shop' && params.get('cat') === 'gift_set' ? 'shop?cat=gift_set' : path;
      nav.querySelectorAll('a').forEach(a => a.classList.toggle('active', a.dataset.href === key));
    },
  };
  site._api = api;
  return api;
}

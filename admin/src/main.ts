// Sign-in, navigation and the routes, kept in the address after the `#`.
import { get, session, Refusal } from './api.ts';
import { announce, h, type Child, add } from './dom.ts';
import { checkupScreen } from './checkup.ts';
import { companiesScreen } from './companies.ts';
import { orderScreen } from './order.ts';
import { ordersScreen } from './orders.ts';
import { quotesScreen } from './quotes.ts';
import { RESOURCES, resourceScreen } from './resources.ts';
import { control, problem } from './ui.ts';

type Screen = (parts: string[], query: URLSearchParams) => Promise<Child>;

const routes: Record<string, Screen> = {
  checkup: checkupScreen,
  quotes: quotesScreen,
  companies: companiesScreen,
  ...Object.fromEntries(Object.keys(RESOURCES).map((slug): [string, Screen] => [slug, (parts, query) => resourceScreen(slug, parts, query)])),
  orders: (parts, query) => parts[0] ? orderScreen(parts[0]) : ordersScreen(query),
};

const listed = (...slugs: string[]): [string, string][] => slugs.map((slug) => [slug, RESOURCES[slug]!.title]);
const NAV: [string, [string, string][]][] = [
  ['Shop health', [['checkup', 'Checkup']]],
  ['Sell', [['orders', 'Orders'], ['quotes', 'Quotes'], ['companies', 'Companies'], ...listed('customers', 'returns', 'reviews')]],
  ['Catalogue', listed('products', 'collections', 'price_lists', 'stock', 'configurators', 'attributes')],
  ['Rules', listed('discounts', 'shipping_zones', 'tax_rates', 'locations')],
  ['Shop', listed('storefronts', 'markets', 'pages', 'menus', 'redirects', 'translations', 'webhooks', 'messages', 'settings')],
];

const root = document.getElementById('app')!;
let turn = 0;
let home: Promise<string> | undefined;

function signIn(): void {
  const key = control({ name: 'key', label: 'Secret key', hint: 'Starts with sk_. It is kept in this browser tab only and forgotten when you close it.' });
  key.input.setAttribute('type', 'password');
  (key.input as HTMLInputElement).autocomplete = 'off';
  const out = h('div', {});
  const el = h('form', { class: 'signin', noValidate: true }, h('h1', {}, 'Shop admin'), key.el, out, h('button', { type: 'submit', class: 'primary' }, 'Sign in'));
  el.addEventListener('submit', async (event) => {
    event.preventDefault();
    out.replaceChildren();
    const value = key.input.value.trim();
    if (!value.startsWith('sk_')) { key.error('A secret key starts with sk_.'); key.input.focus(); return; }
    key.error('');
    session.key = value;
    try {
      await get('/v1/admin/orders', { limit: 1 });
      draw();
    } catch (error) {
      session.end();
      out.replaceChildren(problem(error));
    }
  });
  root.replaceChildren(h('main', { id: 'main', tabIndex: -1 }, el));
  key.input.focus();
}

function shell(): HTMLElement {
  const found = document.getElementById('main');
  if (found && found.parentElement?.classList.contains('shell')) return found;
  const main = h('main', { id: 'main', tabIndex: -1 });
  root.replaceChildren(h('div', { class: 'shell' },
    h('nav', { class: 'side', 'aria-label': 'Main' },
      NAV.map(([group, links]) => h('div', {}, h('p', { class: 'group' }, group), h('ul', {}, links.map(([path, label]) => h('li', {}, h('a', { href: `#/${path}` }, label)))))),
      h('button', { type: 'button', class: 'quiet', onclick: () => { session.end(); home = undefined; location.hash = ''; signIn(); } }, 'Sign out')),
    main));
  return main;
}

async function draw(keepFocus = false): Promise<void> {
  if (!session.key) return signIn();
  const mine = ++turn;
  const [path, search] = location.hash.replace(/^#\/?/, '').split('?');
  const [name = '', ...parts] = path!.split('/').map(decodeURIComponent);
  const main = shell();
  // A shop nobody has ordered from yet starts at its checkup.
  home ??= get<{ data: unknown[] }>('/v1/admin/orders', { limit: 1 }).then((p) => p.data.length ? 'orders' : 'checkup', () => 'orders');
  const current = name || await home;
  for (const link of root.querySelectorAll<HTMLAnchorElement>('nav.side a')) {
    if (link.hash === `#/${current}`) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current');
  }
  main.setAttribute('aria-busy', 'true');
  const scrolled = scrollY;
  let content: Child;
  try {
    const screen = routes[current];
    content = screen ? await screen(parts, new URLSearchParams(search)) : h('h1', { tabIndex: -1 }, 'There is no such page.');
  } catch (error) {
    if (error instanceof Refusal && error.status === 401) return;
    content = [h('h1', { tabIndex: -1 }, 'That did not work'), problem(error)];
  }
  if (mine !== turn || !session.key) return;
  main.replaceChildren();
  add(main, [content]);
  main.removeAttribute('aria-busy');
  const heading = main.querySelector('h1');
  document.title = `${heading?.textContent ?? 'Shop admin'} · Shop admin`;
  if (keepFocus) { scrollTo(0, scrolled); main.focus({ preventScroll: true }); } else { scrollTo(0, 0); heading?.focus({ preventScroll: true }); announce(heading?.textContent ?? ''); }
}

addEventListener('hashchange', () => { if (location.hash !== '#main') void draw(); });
addEventListener('redraw', () => void draw(true));
addEventListener('signed-out', () => { home = undefined; signIn(); announce('Signed out: the key was not accepted.'); });
document.querySelector('.skip')!.addEventListener('click', (event) => { event.preventDefault(); document.getElementById('main')?.focus(); });
void draw();

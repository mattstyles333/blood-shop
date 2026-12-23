// What stands between this shop and a sale, in the server's words.
import { all, get } from './api.ts';
import { h, uid, type Child } from './dom.ts';
import { words } from './ui.ts';

interface Checkup { storefront: string; ready: boolean; findings: { code: string; blocks_sale: boolean; shopper_sees: string; fix: string }[] }

/** Where in the console a finding is mended. */
const WHERE: Record<string, string> = {
  storefront_disabled: 'storefronts', no_urls: 'storefronts', no_checkout: 'storefronts', no_products: 'products', no_market: 'markets',
  no_delivery: 'shipping_zones', no_tax_rate: 'tax_rates', price_problems: 'price_lists', no_contact: 'settings', no_policies: 'settings', untranslated: 'translations',
};

export async function checkupScreen(_: string[], query: URLSearchParams): Promise<Child> {
  const code = query.get('storefront') ?? '';
  const [report, shops] = await Promise.all([
    get<Checkup>('/v1/admin/checkup', { storefront: code }),
    all<{ code: string; name: string }>('/v1/admin/storefronts', {}, 100),
  ]);
  const id = uid();
  const select = h('select', { id }, shops.rows.map((s) => h('option', { value: s.code }, s.name)));
  select.value = report.storefront;
  select.addEventListener('change', () => { location.hash = `#/checkup?storefront=${encodeURIComponent(select.value)}`; });
  const list = (title: string, findings: Checkup['findings']) => findings.length ? [h('h2', {}, title), h('ul', { class: 'findings' }, findings.map((f) =>
    h('li', {}, h('strong', {}, words(f.code)), h('p', {}, `Shoppers see: ${f.shopper_sees}`), h('p', {}, f.fix),
      WHERE[f.code] ? h('a', { href: `#/${WHERE[f.code]}` }, `Open ${words(WHERE[f.code]!).toLowerCase()}`) : null)))] : null;
  return [
    h('h1', { tabIndex: -1 }, 'Checkup'),
    shops.rows.length > 1 ? h('div', { class: 'field' }, h('label', { for: id }, 'Storefront'), select) : null,
    h('p', {}, report.ready ? h('span', { class: 'state good' }, 'This shop can sell.') : h('span', { class: 'state bad' }, 'This shop cannot sell yet.')),
    list('Stops a sale', report.findings.filter((f) => f.blocks_sale)),
    list('Worth mending', report.findings.filter((f) => !f.blocks_sale)),
    report.findings.length ? null : h('p', {}, 'Nothing to mend.'),
  ];
}

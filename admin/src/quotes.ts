// Quotes: what waits for an offer first, and the form that makes one.
import { get, seg, write, type Page } from './api.ts';
import { h, type Child } from './dom.ts';
import { pager } from './orders.ts';
import { country, lineAmount, loadShop, marketName, titleOf } from './shop.ts';
import type { Address, Line, Totals } from './types.ts';
import { action, amountOf, done, facts, form, invalid, major, money, opt, section, shown, state, table, when, type Field } from './ui.ts';

interface Summary { id: string; number: number; status: string; email: string; company_id: string | null; company_name: string | null; currency: string; offered_total: number | null; created_at: string }
interface Quote {
  id: string; number: string; status: string; created_at: string; expires_at: string | null; ended_at: string | null; email: string;
  company: { id: string; name: string } | null; po_number: string | null; market: string; currency: string; lines: Line[]; totals: Totals;
  tax_included: boolean; total_is_partial: boolean; shipping_address: Address | null; shipping_option: string | null; shipping_options: { code: string; name: string }[]; note: string | null; message: string | null; order_id: string | null;
}

const VIEWS: [string, string][] = [['requested', 'Waiting for an offer'], ['offered', 'Offered'], ['accepted', 'Accepted'], ['declined', 'Declined'], ['expired', 'Expired'], ['all', 'All quotes']];

export async function quotesScreen(parts: string[], query: URLSearchParams): Promise<Child> {
  if (parts[0]) return quoteScreen(parts[0]);
  const view = query.get('view') ?? 'requested';
  const page = await get<Page<Summary>>('/v1/admin/quotes', { status: view === 'all' ? '' : view, limit: 50, cursor: query.get('cursor') ?? '' });
  return [
    h('h1', { tabIndex: -1 }, 'Quotes'),
    h('nav', { class: 'tabs', 'aria-label': 'Quote views' }, VIEWS.map(([name, label]) => h('a', { href: `#/quotes?view=${name}`, 'aria-current': name === view ? 'page' : undefined }, label))),
    table('Quotes', [
      { head: 'Quote', cell: (q) => h('a', { href: `#/quotes/${seg(q.id)}` }, `#${q.number}`) },
      { head: 'Asked', cell: (q) => when(q.created_at) },
      { head: 'Customer', cell: (q) => q.email },
      { head: 'Company', cell: (q) => q.company_id ? h('a', { href: `#/companies/${seg(q.company_id)}` }, q.company_name ?? 'Company') : '' },
      { head: 'Status', cell: (q) => state(q.status) },
      { head: 'Offered', cell: (q) => money(q.offered_total, q.currency), num: true },
    ], page.data, view === 'requested' ? 'No quote waits for an offer.' : 'No quote here.'),
    pager(query, page.page.next_cursor),
  ];
}

async function quoteScreen(id: string): Promise<Child> {
  const [q] = await Promise.all([get<Quote>(`/v1/quotes/${seg(id)}`), loadShop()]);
  const c = q.currency;
  const offer = (q.status === 'requested' || q.status === 'offered') && !q.order_id;
  return [
    h('p', { class: 'crumbs' }, h('a', { href: '#/quotes' }, 'Quotes')),
    h('h1', { tabIndex: -1 }, `Quote #${q.number}`),
    h('p', {}, state(q.status)),
    offer ? h('div', { class: 'actions' }, action(q.status === 'offered' ? 'Change the offer' : 'Make the offer', 'Offer prices', (d) => form(
      [...q.lines.flatMap((l, i): Field[] => {
        const name = titleOf(l);
        return [
          { name: `lines[${i}].unit_amount`, label: `${name} (${l.quantity}): price of one`, type: 'money', currency: c, value: l.unit ? major(l.unit.amount, c) : '', hint: q.tax_included ? 'With tax, as the market states prices.' : 'Without tax.' },
          { name: `lines[${i}].line_charge_amount`, label: `${name}: one-off charge`, type: 'money', currency: c, hint: 'Once for the line. Empty keeps the charge as it is; 0 removes it.' },
          { name: `lines[${i}].note`, label: `${name}: note` },
        ];
      }), { name: 'message', label: 'Message to the shopper', type: 'textarea', value: q.message ?? '' },
      { name: 'valid_days', label: 'Days the offer stands', type: 'number', value: 30, hint: '1 to 365.' }],
      'Send the offer', async (v) => {
        // Only what staff changed is sent: the price shown may be net of an exemption.
        const lines = q.lines.flatMap((l, i) => {
          const at = `lines[${i}]`;
          const note = opt(v[`${at}.note`]);
          const price = v[`${at}.unit_amount`];
          const unit = price && !(l.unit && price === major(l.unit.amount, c)) ? amountOf(v, `${at}.unit_amount`, c) : undefined;
          const charge = v[`${at}.line_charge_amount`] ? amountOf(v, `${at}.line_charge_amount`, c) : undefined;
          return unit === undefined && charge === undefined && !note ? [] : [{ id: l.id, unit_amount: unit, line_charge_amount: charge, note }];
        });
        await write('POST', `/v1/admin/quotes/${seg(q.id)}/offer`, { lines, message: opt(v.message), valid_days: Number(v.valid_days) });
        done(d, 'Offer sent to the shopper.');
      }, h('p', { class: 'hint' }, 'The shopper gets a mail. A price or charge you do not change stays as it is.')), 'primary')) : null,
    section('Items', table('Items', [
      { head: 'Item', cell: (l) => [titleOf(l),
        l.configuration ? h('small', {}, l.configuration.summary.map((r) => `${r.label}: ${r.private ? 'private' : r.deferred ? 'later' : r.value ?? ''}`).join('; ')) : null] },
      { head: 'Units', cell: (l) => l.quantity, num: true },
      { head: 'Price of one', cell: (l) => shown(l.unit) || 'On request', num: true },
      { head: q.tax_included ? 'Line' : 'Line, without tax', cell: (l) => lineAmount(l, q.tax_included), num: true },
    ], q.lines)),
    h('div', { class: 'two' },
      section(q.total_is_partial ? 'Totals so far (not every line is priced)' : 'Totals', facts([['Goods', shown(q.totals.subtotal)], ['Discount', shown(q.totals.discount)], ['Delivery', shown(q.totals.shipping)],
        [q.tax_included ? 'Tax included' : 'Tax', shown(q.totals.tax)], ['Total', h('strong', {}, shown(q.totals.total) || 'Not priced yet')]])),
      section('Request', facts([['Email', q.email], ['Company', q.company ? h('a', { href: `#/companies/${seg(q.company.id)}` }, q.company.name) : ''],
        ['Their note', q.note], ['Your message', q.message], ['PO number', q.po_number], ['Delivery', q.shipping_options.find((o) => o.code === q.shipping_option)?.name ?? q.shipping_option],
        ['Market', marketName(q.market)],
        ['Deliver to', q.shipping_address ? [q.shipping_address.line1, q.shipping_address.city, q.shipping_address.postcode, country(q.shipping_address.country)].filter(Boolean).join(', ') : ''],
        ['Asked', when(q.created_at)], ['Offer ends', when(q.expires_at)], ['Ended', when(q.ended_at)],
        ['Order', q.order_id ? h('a', { href: `#/orders/${seg(q.order_id)}` }, 'Open the order') : '']]))),
  ];
}

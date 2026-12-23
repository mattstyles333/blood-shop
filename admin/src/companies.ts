// Companies: applications to decide on, members and their limits, credit terms.
import { get, seg, write, type Page } from './api.ts';
import { h, type Child } from './dom.ts';
import { pager } from './orders.ts';
import { country } from './shop.ts';
import type { Address } from './types.ts';
import { action, amountOf, done, facts, form, major, opt, section, shown, state, table, when, words, invalid, type Field, type Money, type Values } from './ui.ts';

interface Member { customer_id: string; email: string; first_name: string | null; last_name: string | null; role: string; order_limit: Money | null }
interface Invite { id: string; email: string; role: string; order_limit: Money | null; expires_at: string }
interface Company {
  id: string; name: string; status: string; vat_number: string | null; registration_number: string | null; website: string | null; currency: string | null;
  terms_days: number | null; credit_limit: Money | null; tax_exempt: boolean; note: string | null; owed: Money | null; members: Member[]; invites: Invite[];
  same_tax_id: { id: string; name: string; status: string }[]; addresses: { id: string; label: string | null; address: Address; is_default_shipping: boolean; is_default_billing: boolean }[];
  needs: { code: string; message: string }[]; created_at: string;
}

const VIEWS: [string, string][] = [['applied', 'Applications'], ['approved', 'Approved'], ['suspended', 'Suspended'], ['rejected', 'Rejected'], ['all', 'All companies']];
const ROLES: [string, string][] = [['buyer', 'Buyer'], ['admin', 'Admin (approves and invites)'], ['viewer', 'Viewer']];
const link = (c: { id: string; name: string }) => h('a', { href: `#/companies/${seg(c.id)}` }, c.name);

const details = (c?: Company): Field[] => [
  { name: 'name', label: 'Name', value: c?.name ?? '', required: true },
  { name: 'vat_number', label: 'VAT number', value: c?.vat_number ?? '' },
  { name: 'registration_number', label: 'Registration number', value: c?.registration_number ?? '' },
  { name: 'website', label: 'Website', value: c?.website ?? '' },
];

export async function companiesScreen(parts: string[], query: URLSearchParams): Promise<Child> {
  if (parts[0]) return companyScreen(parts[0]);
  const view = query.get('view') ?? 'all';
  const page = await get<Page<Company>>('/v1/admin/companies', { status: view === 'all' ? '' : view, limit: 50, cursor: query.get('cursor') ?? '' });
  return [
    h('h1', { tabIndex: -1 }, 'Companies'),
    h('nav', { class: 'tabs', 'aria-label': 'Company views' }, VIEWS.map(([name, label]) => h('a', { href: `#/companies?view=${name}`, 'aria-current': name === view ? 'page' : undefined }, label))),
    h('div', { class: 'actions' }, action('New company', 'New company', (d) => form(details(), 'Create', async (v) => {
      const made = await write<Company>('POST', '/v1/admin/companies', { name: v.name, vat_number: opt(v.vat_number), registration_number: opt(v.registration_number), website: opt(v.website) });
      d.close();
      location.hash = `#/companies/${seg(made.id)}`;
    }))),
    table('Companies', [
      { head: 'Company', cell: (c) => link(c) },
      { head: 'Status', cell: (c) => state(c.status) },
      { head: 'Members', cell: (c) => c.members.length, num: true },
      { head: 'Credit limit', cell: (c) => shown(c.credit_limit), num: true },
      { head: 'Owes', cell: (c) => shown(c.owed), num: true },
      { head: 'To do', cell: (c) => c.status === 'applied' ? 'Approve or reject' : c.needs.map((n) => n.message).join(' ') },
    ], page.data, view === 'applied' ? 'No application waits.' : 'No company here.'),
    pager(query, page.page.next_cursor),
  ];
}

async function companyScreen(id: string): Promise<Child> {
  const c = await get<Company>(`/v1/admin/companies/${seg(id)}`);
  const base = `/v1/admin/companies/${seg(c.id)}`;
  const currency = c.currency ?? c.credit_limit?.currency ?? '';
  const decide = (verb: string, label: string, said: string, style = '') => action(label, `${label} ${c.name}`, (d) => form([], label, async () => {
    await write('POST', `${base}/${verb}`);
    done(d, said);
  }, null, style === 'danger'), style);
  const limit = (v: Values): number | undefined => v.order_limit ? amountOf(v, 'order_limit', currency) : undefined;
  const limitField = (value: Money | null): Field[] => currency ? [{ name: 'order_limit', label: 'Largest order without approval', type: 'money', currency, value: value ? major(value.amount, currency) : '', hint: 'Empty: no limit.' }] : [];
  return [
    h('p', { class: 'crumbs' }, h('a', { href: '#/companies' }, 'Companies')),
    h('h1', { tabIndex: -1 }, c.name),
    h('p', {}, state(c.status)),
    c.needs.map((n) => h('p', { class: 'hint' }, n.message)),
    c.same_tax_id.length ? h('p', { class: 'problem' }, 'The same tax number is on: ', c.same_tax_id.map((o) => [link(o), ` (${words(o.status).toLowerCase()}) `])) : null,
    h('div', { class: 'actions', role: 'group', 'aria-label': 'Company actions' },
      c.status === 'applied' || c.status === 'rejected' || c.status === 'suspended' ? decide('approve', 'Approve', 'Company approved.', 'primary') : null,
      c.status === 'applied' ? decide('reject', 'Reject', 'Application rejected.', 'danger') : null,
      c.status === 'approved' ? decide('suspend', 'Suspend', 'Company suspended.', 'danger') : null,
      action('Edit details', 'Edit details', (d) => form(details(c), 'Save', async (v) => {
        await write('PATCH', base, { name: v.name, vat_number: v.vat_number, registration_number: v.registration_number, website: v.website });
        done(d, 'Saved.');
      })),
      action('Credit terms', 'Credit terms', (d) => form(
        [{ name: 'currency', label: 'Currency', value: currency, hint: 'Three letters, like GBP.' },
          { name: 'credit_limit', label: 'Credit limit', type: 'money', currency: currency || undefined, value: c.credit_limit ? major(c.credit_limit.amount, c.credit_limit.currency) : '' },
          { name: 'terms_days', label: 'Days to pay', type: 'number', value: c.terms_days ?? '' },
          { name: 'tax_exempt', label: 'Buys without tax', type: 'checkbox', value: c.tax_exempt },
          { name: 'note', label: 'Note for staff', type: 'textarea', value: c.note ?? '' }],
        'Save terms', async (v) => {
          const code = String(v.currency).toUpperCase();
          if (v.credit_limit && !/^[A-Z]{3}$/.test(code)) throw invalid('currency', 'Name the currency of the limit, like GBP.');
          await write('PUT', `${base}/terms`, {
            currency: code || undefined, credit_limit: v.credit_limit ? amountOf(v, 'credit_limit', code) : undefined,
            terms_days: v.terms_days ? Number(v.terms_days) : undefined, tax_exempt: v.tax_exempt === true, note: opt(v.note),
          });
          done(d, 'Terms saved.');
        }, h('p', { class: 'hint' }, 'These replace the terms as a whole: an empty field removes that term.')))),
    h('div', { class: 'two' },
      section('Credit', facts([['Limit', shown(c.credit_limit) || 'None'], ['Owes now', shown(c.owed)], ['Days to pay', c.terms_days], ['Currency', c.currency], ['Tax', c.tax_exempt ? 'Buys without tax' : 'Pays tax'], ['Note', c.note]])),
      section('Details', facts([['VAT number', c.vat_number], ['Registration', c.registration_number], ['Website', c.website], ['Applied', when(c.created_at)],
        ['Addresses', c.addresses.length ? c.addresses.map((a) => h('div', {}, [a.label, a.address.line1, a.address.city, a.address.postcode, country(a.address.country)].filter(Boolean).join(', '), a.is_default_shipping ? ' (delivery)' : '', a.is_default_billing ? ' (billing)' : '')) : '']]))),
    section('Members', table('Members', [
      { head: 'Person', cell: (m) => [[m.first_name, m.last_name].filter(Boolean).join(' '), h('small', {}, m.email)] },
      { head: 'Role', cell: (m) => words(m.role) },
      { head: 'Order limit', cell: (m) => shown(m.order_limit) || 'None', num: true },
      {
        head: 'Action', cell: (m) => h('span', { class: 'row' },
          action('Change', `Change ${m.email}`, (d) => form([{ name: 'role', label: 'Role', type: 'select', options: ROLES, value: m.role }, ...limitField(m.order_limit)], 'Save', async (v) => {
            await write('PUT', `${base}/members/${seg(m.customer_id)}`, { role: v.role, order_limit: limit(v) });
            done(d, 'Member changed.');
          })),
          action('Remove', `Remove ${m.email}`, (d) => form([], 'Remove member', async () => {
            await write('DELETE', `${base}/members/${seg(m.customer_id)}`);
            done(d, 'Member removed.');
          }, null, true))),
      },
    ], c.members, 'Nobody has joined yet.')),
    section('Invitations', table('Invitations', [
      { head: 'Email', cell: (i) => i.email },
      { head: 'Role', cell: (i) => words(i.role) },
      { head: 'Order limit', cell: (i) => shown(i.order_limit) || 'None', num: true },
      { head: 'Ends', cell: (i) => when(i.expires_at) },
      {
        head: 'Action', cell: (i) => action('Withdraw', `Withdraw the invitation of ${i.email}`, (d) => form([], 'Withdraw', async () => {
          await write('DELETE', `${base}/invites/${seg(i.id)}`);
          done(d, 'Invitation withdrawn.');
        }, null, true)),
      },
    ], c.invites, 'No invitation is open.'),
    h('div', { class: 'actions' }, action('Invite somebody', 'Invite to the company', (d) => form(
      [{ name: 'email', label: 'Email', type: 'email', required: true }, { name: 'role', label: 'Role', type: 'select', options: ROLES }, ...limitField(null)],
      'Send invitation', async (v) => {
        await write('POST', `${base}/invites`, { email: v.email, role: v.role, order_limit: limit(v) });
        done(d, 'Invitation sent.');
      })))),
  ];
}

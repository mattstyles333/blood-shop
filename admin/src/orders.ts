// The order list: what needs somebody first, then the filters of the API.
import { all, get, seg, type Page } from './api.ts';
import { h, type Child } from './dom.ts';
import type { Row, StaffOrder } from './types.ts';
import { money, state, table, when, words, type Column } from './ui.ts';

const VIEWS: [string, string][] = [
  ['attention', 'Needs attention'], ['held', 'Payment held'], ['confirm', 'Awaiting confirmation'], ['needs', 'Needs open'],
  ['refund', 'Refund due'], ['ship', 'Ready to ship'], ['all', 'All orders'],
];

/** The list says nothing about open questions or money owed back, so this many orders are opened. */
const SCAN = 60;

interface Found { row: Row; why: string[]; rank: number }

async function details(rows: Row[]): Promise<Map<string, StaffOrder>> {
  const found = new Map<string, StaffOrder>();
  const queue = [...rows];
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let row = queue.shift(); row; row = queue.shift()) found.set(row.id, await get<StaffOrder>(`/v1/admin/orders/${seg(row.id)}`));
  }));
  return found;
}

const openNeeds = (o: StaffOrder): string[] => o.order.needs.filter((n) => n.status === 'open' && n.code !== 'refund_due').map((n) => n.message);
const toShip = (r: Row): boolean => r.status === 'confirmed' && !r.hold && (r.fulfilment_status === 'unfulfilled' || r.fulfilment_status === 'part_shipped' || r.fulfilment_status === 'in_progress');

async function attention(view: string): Promise<{ found: Found[]; note: string }> {
  const [held, waiting, confirmed, latest] = await Promise.all([
    all<Row>('/v1/admin/orders', { hold: 'any' }, 200),
    all<Row>('/v1/admin/orders', { status: 'awaiting_confirmation' }, 200),
    all<Row>('/v1/admin/orders', { status: 'confirmed' }, 200),
    get<Page<Row>>('/v1/admin/orders', { limit: SCAN }),
  ]);
  const rows = new Map<string, Row>();
  for (const row of [...held.rows, ...waiting.rows, ...confirmed.rows, ...latest.data]) rows.set(row.id, row);
  const scanned = ['attention', 'needs', 'refund'].includes(view)
    ? [...rows.values()].filter((r) => r.status !== 'pending_payment').sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, SCAN)
    : [];
  const opened = await details(scanned);
  const found: Found[] = [];
  for (const row of rows.values()) {
    const detail = opened.get(row.id);
    const needs = detail ? openNeeds(detail) : [];
    const marks: [boolean, string, number, string][] = [
      [!!row.hold, `Held: ${words(row.hold ?? '').toLowerCase()}`, 0, 'held'],
      [row.status === 'awaiting_confirmation', 'Price and confirm', 1, 'confirm'],
      [needs.length > 0, needs.join(' '), 2, 'needs'],
      [(detail?.refund_due ?? 0) > 0, `Refund ${money(detail?.refund_due, row.currency)}`, 3, 'refund'],
      [toShip(row) && !needs.length, 'Ready to ship', 4, 'ship'],
    ];
    const mine = marks.filter(([on, , , name]) => on && (view === 'attention' || view === name));
    if (mine.length) found.push({ row, why: mine.map(([, why]) => why), rank: mine[0]![2] });
  }
  found.sort((a, b) => a.rank - b.rank || a.row.created_at.localeCompare(b.row.created_at));
  const cut = held.more || waiting.more || confirmed.more;
  const note = [
    scanned.length ? `Open questions and refunds are read from the ${scanned.length} newest orders that could have one.` : '',
    cut ? 'Only the 200 newest of each state are listed; use All orders for the rest.' : '',
  ].filter(Boolean).join(' ');
  return { found, note };
}

const columns: Column<Found>[] = [
  { head: 'Order', cell: ({ row }) => h('a', { href: `#/orders/${seg(row.id)}` }, row.number ? `#${row.number}` : 'Not numbered') },
  { head: 'Placed', cell: ({ row }) => when(row.created_at) },
  { head: 'Customer', cell: ({ row }) => row.email },
  { head: 'Status', cell: ({ row }) => [state(row.status), ' ', state(row.hold)] },
  { head: 'Payment', cell: ({ row }) => state(row.payment_status) },
  { head: 'Goods', cell: ({ row }) => state(row.fulfilment_status) },
  { head: 'Total', cell: ({ row }) => money(row.total, row.currency), num: true },
];

function tabs(view: string): HTMLElement {
  return h('nav', { class: 'tabs', 'aria-label': 'Order views' },
    VIEWS.map(([name, label]) => h('a', { href: `#/orders?view=${name}`, 'aria-current': name === view ? 'page' : undefined }, label)));
}

function filters(query: URLSearchParams): HTMLElement {
  const pick = (name: string, label: string, values: string[]) => {
    const select = h('select', { name, id: `q-${name}` }, h('option', { value: '' }, 'Any'), values.map((v) => h('option', { value: v }, words(v))));
    select.value = query.get(name) ?? '';
    return h('div', { class: 'field' }, h('label', { for: `q-${name}` }, label), select);
  };
  const el = h('form', { class: 'filters', role: 'search' },
    h('div', { class: 'field' }, h('label', { for: 'q-email' }, 'Customer email'), h('input', { id: 'q-email', name: 'email', type: 'email', value: query.get('email') ?? '' })),
    pick('status', 'Status', ['pending_payment', 'awaiting_confirmation', 'confirmed', 'completed', 'cancelled']),
    pick('payment_status', 'Payment', ['unpaid', 'paid', 'on_account', 'part_refunded', 'refunded']),
    pick('fulfilment_status', 'Goods', ['unfulfilled', 'in_progress', 'part_shipped', 'shipped', 'delivered', 'returned']),
    pick('hold', 'Hold', ['any', 'stock_short', 'amount_mismatch', 'late_payment']),
    h('button', { type: 'submit' }, 'Search'));
  el.addEventListener('submit', (event) => {
    event.preventDefault();
    const params = new URLSearchParams({ view: 'all' });
    for (const [name, value] of new FormData(el)) if (value) params.set(name, String(value));
    location.hash = `#/orders?${params}`;
  });
  return el;
}

export async function ordersScreen(query: URLSearchParams): Promise<Child> {
  const view = query.get('view') ?? 'attention';
  const head = [h('h1', { tabIndex: -1 }, 'Orders'), tabs(view)];
  if (view !== 'all') {
    const { found, note } = await attention(view);
    const why: Column<Found> = { head: 'To do', cell: (f) => f.why.join('. ') };
    return [head, note ? h('p', { class: 'hint' }, note) : null,
      table(VIEWS.find(([name]) => name === view)?.[1] ?? 'Orders', [columns[0]!, why, ...columns.slice(1)], found, 'Nothing waits for you here.')];
  }
  const asked = Object.fromEntries(['email', 'status', 'payment_status', 'fulfilment_status', 'hold', 'cursor'].map((k) => [k, query.get(k) ?? '']));
  const page = await get<Page<Row>>('/v1/admin/orders', { ...asked, limit: 50 });
  return [head, filters(query),
    table('All orders', columns, page.data.map((row) => ({ row, why: [], rank: 0 })), 'No order matches.'),
    pager(query, page.page.next_cursor)];
}

export function pager(query: URLSearchParams, next: string | null): Child {
  const to = (cursor: string | null) => {
    const params = new URLSearchParams(query);
    if (cursor) params.set('cursor', cursor); else params.delete('cursor');
    return `${location.hash.split('?')[0]}?${params}`;
  };
  return h('p', { class: 'pager' },
    query.get('cursor') ? h('a', { href: to(null) }, 'First page') : null,
    next ? h('a', { href: to(next) }, 'Next page') : null);
}

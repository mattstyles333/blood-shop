// One order with everything on it, and every action staff take on it.
import { get, seg, send, write } from './api.ts';
import { h, uid, type Child } from './dom.ts';
import type { Line, Need, StaffOrder, Step } from './types.ts';
import { country, lineAmount, loadShop, marketName, titleOf } from './shop.ts';
import { action, amountOf, control, done, facts, form, invalid, major, money, opt, pressed, section, shown, state, table, when, words, type Dialog, type Field, type Values } from './ui.ts';

export async function orderScreen(id: string): Promise<Child> {
  const [staff] = await Promise.all([get<StaffOrder>(`/v1/admin/orders/${seg(id)}`), loadShop()]);
  const o = staff.order;
  const lineName = (lineId: string | null): string => {
    const line = o.lines.find((l) => l.id === lineId);
    return line ? titleOf(line) : '';
  };
  const left = (lineId: string): number => {
    const l = staff.lines.find((s) => s.line_id === lineId);
    return l ? l.quantity - l.shipped - l.cancelled : 0;
  };
  const post = async (d: Dialog, path: string, body: unknown, said: string) => {
    await write('POST', `/v1/admin/orders/${seg(o.id)}${path}`, body);
    done(d, said);
  };
  return [
    h('p', { class: 'crumbs' }, h('a', { href: '#/orders' }, 'Orders')),
    h('header', { class: 'head' },
      h('h1', { tabIndex: -1 }, o.number ? `Order #${o.number}` : 'Order'),
      facts([['Order', state(o.status)], ['Payment', state(o.payment_status)], ['Goods', state(o.fulfilment_status)], ['Held', state(staff.hold)]]),
      o.being_checked ? h('p', { class: 'hint' }, 'A payment is being checked with the provider.') : null),
    actions(staff, post, left, lineName),
    needs(o.needs, lineName, post, staff),
    section('Items', o.lines.map((line) => lineView(line, left(line.id), o.tax_included))),
    privateAnswers(o.id, lineName),
    h('div', { class: 'two' },
      section('Money', moneyView(staff)),
      section('Customer and delivery', facts([
        ['Email', o.email], ['Phone', o.phone], ['Company', o.company ? h('a', { href: `#/companies/${seg(o.company.id)}` }, o.company.name) : ''],
        ['PO number', o.po_number], ['Their note', o.note], ['Delivery', o.shipping_option?.name ?? ''],
        ['Deliver to', address(o.shipping_address)], ['Bill to', address(o.billing_address)], ['Market', marketName(o.market)],
      ]))),
    o.shipments.length ? section('Parcels', table('Parcels', [
      { head: 'Sent', cell: (s) => when(s.shipped_at) },
      { head: 'Carrier', cell: (s) => s.carrier },
      { head: 'Tracking', cell: (s) => s.tracking_url && /^https?:/.test(s.tracking_url) ? h('a', { href: s.tracking_url, rel: 'noreferrer', target: '_blank' }, s.tracking_number ?? 'Track') : s.tracking_number },
      { head: 'Units', cell: (s) => s.lines.map((l) => `${l.quantity} × ${lineName(l.line_id)}`).join('; ') },
    ], o.shipments)) : null,
    o.intakes.length ? intakes(staff, lineName, post) : null,
    o.returns.length ? returns(staff, lineName) : null,
    h('div', { class: 'two' }, notes(staff), section('Timeline', timeline(staff))),
  ];
}

type Post = (d: Dialog, path: string, body: unknown, said: string) => Promise<void>;

const address = (a: StaffOrder['order']['shipping_address']): Child =>
  a ? h('address', {}, [`${a.first_name} ${a.last_name}`, a.company, a.line1, a.line2, [a.city, a.region, a.postcode].filter(Boolean).join(' '), country(a.country)]
    .filter(Boolean).map((text) => [text, h('br')])) : '';

function lineView(line: Line, unsent: number, taxIncluded: boolean): HTMLElement {
  const config = line.configuration;
  return h('article', { class: 'line' },
    h('div', { class: 'line-head' },
      h('h3', {}, `${line.quantity} × ${titleOf(line)}`),
      h('span', { class: 'num' }, lineAmount(line, taxIncluded), taxIncluded ? null : h('small', {}, 'without tax'))),
    h('p', { class: 'hint' }, [line.sku, line.reference ? `Ref ${line.reference}` : '', shown(line.unit) ? `${shown(line.unit)} each` : 'No price yet',
      line.shipped ? `${line.shipped} sent` : '', unsent > 0 ? `${unsent} to send` : '', line.returned ? `${line.returned} returned` : ''].filter(Boolean).join(' · ')),
    line.options.length ? h('p', {}, line.options.map((o) => `${o.label}: ${o.value}`).join(', ')) : null,
    config ? h('dl', { class: 'config' }, config.summary.map((row) => h('div', {}, h('dt', {}, row.label),
      h('dd', {}, row.private ? h('em', {}, 'Private') : row.deferred ? h('em', {}, 'To be sent later') : row.value ?? '')))) : null,
    config?.price_lines.length ? h('details', {}, h('summary', {}, 'How the price is made'),
      h('dl', { class: 'config' }, config.price_lines.map((p) => h('div', {}, h('dt', {}, p.label), h('dd', {}, p.included ? 'Included' : shown(p.amount)))))) : null,
    config?.confirm_pd?.length ? h('p', { class: 'hint' }, `Check the pupil distance: ${config.confirm_pd.join(', ')}`) : null);
}

/** Private answers are read only on a press: the server records the read. */
function privateAnswers(id: string, lineName: (id: string) => string): Child {
  const out = h('div', { 'aria-live': 'polite' });
  interface Data { answers: { line_id: string; field: string; value: unknown; purged: boolean }[]; files: { id: string; filename: string; purged: boolean }[] }
  const show = pressed('Show private answers and files (the read is logged)', async () => {
    const data = await get<Data>(`/v1/admin/orders/${seg(id)}/private_answers`);
    out.replaceChildren();
    if (!data.answers.length && !data.files.length) out.append(h('p', {}, 'This order holds no private answers or files.'));
    if (data.answers.length) out.append(facts(data.answers.map((a) => [`${lineName(a.line_id)}: ${words(a.field)}`, a.purged ? 'Deleted after its keeping time' : plain(a.value)])));
    for (const file of data.files) {
      const note = h('span', {});
      out.append(h('p', {}, file.purged ? `${file.filename} (deleted)` : pressed(`Download ${file.filename}`, async () => {
        const blob = await (await send('GET', `/v1/admin/files/${seg(file.id)}`)).blob();
        const link = h('a', { href: URL.createObjectURL(blob), download: file.filename });
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 10000);
      }, note), note));
    }
  }, out);
  return h('div', { class: 'private' }, show, out);
}

function plain(value: unknown): Child {
  if (value === null || typeof value !== 'object') return String(value ?? '');
  if (Array.isArray(value)) return value.map(String).join(', ');
  return h('dl', { class: 'config' }, Object.entries(value).map(([k, v]) => h('div', {}, h('dt', {}, words(k)), h('dd', {}, plain(v)))));
}

function moneyView(staff: StaffOrder): Child {
  const o = staff.order;
  const c = o.currency;
  const t = o.totals;
  return [
    facts([['Goods', shown(t.subtotal)], ['Discount', shown(t.discount)], ['Delivery', shown(t.shipping)],
      [o.tax_included ? 'Tax included' : 'Tax', shown(t.tax)], ['Total', h('strong', {}, shown(t.total) || 'Not priced yet')],
      ['Money received', money(staff.captured, c)], ['Still owed', money(staff.owed, c)],
      ['Refund due', staff.refund_due ? h('strong', {}, money(staff.refund_due, c)) : money(0, c)],
      ['Given off', staff.given_off ? money(staff.given_off, c) : ''],
      ['Payment due', when(o.payment_due_at)], ['Terms due', when(o.terms_due_at)]]),
    h('h3', {}, 'Ledger'),
    table('Payments and refunds', [
      { head: 'Kind', cell: (e) => e.kind },
      { head: 'State', cell: (e) => [state(e.status), e.note ? ` ${e.note}` : ''] },
      { head: 'Amount', cell: (e) => money(e.amount, e.currency), num: true },
    ], [
      ...staff.payments.map((p) => ({ kind: `Payment (${words(p.provider).toLowerCase()})`, status: p.status, note: [p.late ? 'arrived late' : '', p.dispute ? `disputed: ${words(p.dispute).toLowerCase()}` : ''].filter(Boolean).join(', '), amount: p.captured ?? p.amount, currency: p.currency })),
      ...staff.refunds.map((r) => ({ kind: r.by_hand ? 'Refund sent by hand' : 'Refund', status: r.status, note: '', amount: -r.amount, currency: c })),
    ], 'No money has moved.'),
  ];
}

function actions(staff: StaffOrder, post: Post, left: (id: string) => number, lineName: (id: string) => string): Child {
  const o = staff.order;
  const c = o.currency;
  const unsent = o.lines.filter((l) => left(l.id) > 0);
  const buttons: Child[] = [];

  if (o.status === 'awaiting_confirmation') {
    buttons.push(action('Price and confirm', 'Confirm the order', (d) => form(
      [...o.lines.map((l, i): Field => ({ name: `lines[${i}].unit_amount`, label: `${titleOf(l)}: price of one`, type: 'money', currency: c, value: l.unit ? major(l.unit.amount, c) : '', hint: l.unit ? 'Leave as it is to keep the price.' : 'Needs a price.' })),
        { name: 'shipping_amount', label: 'Delivery', type: 'money', currency: c, hint: 'Only when the delivery was on request, or to change it.' }],
      'Confirm order', async (v) => {
        const lines = o.lines.flatMap((l, i) => {
          const name = `lines[${i}].unit_amount`;
          if (!v[name]) return [];
          const amount = amountOf(v, name, c);
          return l.unit && amount === l.unit.amount ? [] : [{ line: l.id, unit_amount: amount }];
        });
        await post(d, '/confirm', { lines: lines.length ? lines : undefined, shipping_amount: v.shipping_amount ? amountOf(v, 'shipping_amount', c) : undefined }, 'Order confirmed.');
      }), 'primary'));
  }

  if (o.status === 'confirmed' && !staff.hold && unsent.length) {
    buttons.push(action('Ship', 'Ship a parcel', (d) => form(
      [...unsent.map((l, i): Field => ({ name: `lines[${i}].quantity`, label: `${lineName(l.id)}: units in this parcel`, type: 'number', value: left(l.id) })),
        { name: 'carrier', label: 'Carrier' }, { name: 'tracking_number', label: 'Tracking number' }, { name: 'tracking_url', label: 'Tracking link', type: 'url' }],
      'Mark as shipped', async (v) => {
        const lines = unsent.map((l, i) => ({ line_id: l.id, quantity: Number(v[`lines[${i}].quantity`]) })).filter((l) => l.quantity > 0);
        if (!lines.length) throw invalid('lines[0].quantity', 'Put at least one unit in the parcel.');
        await post(d, '/ship', { lines, carrier: opt(v.carrier), tracking_number: opt(v.tracking_number), tracking_url: opt(v.tracking_url) }, 'Parcel recorded.');
      }), 'primary'));
  }

  if (staff.captured > 0 || staff.refund_due > 0 || unsent.length) {
    buttons.push(action('Refund', 'Refund or take units off', (d) => form(
      [{ name: 'amount', label: 'Amount', type: 'money', currency: c, value: staff.refund_due ? major(staff.refund_due, c) : '', hint: 'Leave empty to refund the units taken off below.' },
        ...unsent.map((l, i): Field => ({ name: `lines[${i}].quantity`, label: `Take off units: ${lineName(l.id)} (${left(l.id)} not sent)`, type: 'number', value: 0 })),
        { name: 'to', label: 'Send it to', type: 'select', options: [['', 'The server decides'], ['original', 'The way it was paid'], ['store_credit', 'Store credit'], ['manual', 'By hand (I send it)'], ['account', 'The company account']] },
        { name: 'for', label: 'It is for', type: 'select', options: [['', 'The server decides'], ['goods', 'Goods'], ['payment', 'A payment']] },
        { name: 'reference', label: 'Reference', hint: 'For a refund sent by hand.' },
        { name: 'money', label: 'Send money for the units taken off', type: 'checkbox', value: true }],
      'Refund', async (v) => {
        const lines = unsent.map((l, i) => ({ line_id: l.id, quantity: Number(v[`lines[${i}].quantity`]) })).filter((l) => l.quantity > 0);
        const amount = v.amount ? amountOf(v, 'amount', c) : undefined;
        if (amount === undefined && !lines.length) throw invalid('amount', 'Give an amount or units to take off.');
        await post(d, '/refund', { amount, lines: lines.length ? lines : undefined, to: opt(v.to), for: opt(v.for), reference: opt(v.reference), money: v.money === false ? false : undefined }, 'Refund recorded.');
      }, null, true)));
  }

  if (staff.refund_due > 0 && o.company) {
    buttons.push(action('Keep as company credit', 'Keep the refund as company credit', (d) => form([], 'Keep as credit',
      async () => post(d, '/needs/refund_due/waive', undefined, 'Kept as company credit.'), h('p', {}, `${money(staff.refund_due, c)} stays on the company's account.`))));
  }

  if (staff.owed > 0 && o.status !== 'cancelled') {
    buttons.push(action('Mark paid', 'Record money received elsewhere', (d) => form(
      [{ name: 'amount', label: 'Amount received', type: 'money', currency: c, value: major(staff.owed, c) }],
      'Record payment', async (v) => post(d, '/mark_paid', { amount: amountOf(v, 'amount', c) }, 'Payment recorded.'))));
  }

  if (o.status === 'confirmed' && !staff.hold && unsent.length) {
    buttons.push(action('Hold', 'Stop shipping', (d) => form([{ name: 'note', label: 'Note for staff' }], 'Hold: stock is short',
      async (v) => post(d, '/hold', { reason: 'stock_short', note: opt(v.note) }, 'Order held.'))));
  }
  if (staff.hold) {
    buttons.push(action('Release hold', 'Release the hold', (d) => form([], 'Release hold',
      async () => post(d, '/release_hold', { captured: staff.hold === 'stock_short' ? undefined : staff.captured }, 'Hold released.'),
      h('p', {}, staff.hold === 'stock_short' ? 'Shipping can go on.' : `The money received, ${money(staff.captured, c)}, is kept and the order goes on.`)), 'primary'));
  }

  if (o.status !== 'cancelled' && o.status !== 'completed' && !staff.lines.some((l) => l.shipped > 0)) {
    buttons.push(action('Cancel order', 'Cancel the order', (d) => form(
      [{ name: 'refund', label: 'Money already taken', type: 'select', options: [['', staff.captured ? 'Choose' : 'None was taken'], ['full', 'Refund it in full'], ['none', 'Keep it']] }],
      'Cancel the order', async (v) => post(d, '/cancel', { refund: opt(v.refund) }, 'Order cancelled.'),
      h('p', {}, 'Stock goes back. This cannot be undone.'), true), 'danger'));
  }

  return buttons.length ? h('div', { class: 'actions', role: 'group', 'aria-label': 'Order actions' }, buttons) : null;
}

function needs(list: Need[], lineName: (id: string | null) => string, post: Post, staff: StaffOrder): Child {
  if (!list.length) return null;
  return section('Needs', table('Needs', [
    { head: 'Asks for', cell: (n) => n.message },
    { head: 'Item', cell: (n) => lineName(n.line_id) },
    { head: 'State', cell: (n) => state(n.status) },
    {
      head: 'Action', cell: (n) => n.status !== 'open' || !n.line_id || n.code === 'refund_due' || staff.order.status === 'cancelled' ? '' : h('span', { class: 'row' },
        n.input ? action('Answer', `Answer: ${n.input.label}`, (d) => answerForm(n.input!, async (answer) =>
          post(d, `/needs/${seg(n.code)}/answer`, { line: n.line_id, answer }, 'Answer saved.'))) : null,
        action('Waive', 'Go on without this', (d) => form([], 'Waive the question',
          async () => post(d, `/needs/${seg(n.code)}/waive`, { line: n.line_id }, 'Question waived.'), h('p', {}, n.message)))),
    },
  ], list));
}

/** The same answer `products.configure` takes for this step. */
function answerForm(step: Step, save: (answer: unknown) => Promise<void>): HTMLElement {
  const help = step.help ? h('p', { class: 'hint' }, step.help) : null;
  if (step.kind === 'choice') {
    return form([{ name: 'answer', label: step.label, type: 'select', options: step.options.map((o) => [o.id, o.label]) }], 'Save answer',
      async (v) => save(v.answer), help);
  }
  if (step.kind === 'multi_choice') {
    return form(step.options.map((o) => ({ name: o.id, label: o.label, type: 'checkbox' })), 'Save answer',
      async (v) => save(step.options.filter((o) => v[o.id]).map((o) => o.id)), help);
  }
  if (step.kind === 'form') {
    return form(step.fields.map((f) => f.kind === 'choice'
      ? { name: f.id, label: f.label, type: 'select', options: [['', 'Not given'], ...f.options.map((o): [string, string] => [o.id, o.label])], hint: f.help }
      : { name: f.id, label: f.label, type: f.kind === 'number' ? 'number' : 'text', required: f.required, hint: f.help }),
    'Save answer', async (v) => save(Object.fromEntries(step.fields.flatMap((f) => v[f.id] === '' ? [] : [[f.id, f.kind === 'number' ? Number(v[f.id]) : v[f.id]]]))), help);
  }
  if (step.kind === 'file') {
    return h('p', {}, 'This question asks for a file. Staff cannot upload one here: ask the shopper to send it, or waive the question.');
  }
  return form([{ name: 'answer', label: step.label, type: 'textarea' }], 'Save answer', async (v) => save(v.answer), help);
}

function intakes(staff: StaffOrder, lineName: (id: string) => string, post: Post): Child {
  const next: Record<string, string> = { awaiting_item: 'received', received: 'in_work', in_work: 'ready', ready: 'returned' };
  return section('Goods sent in', table('Goods sent in', [
    { head: 'Item', cell: (i) => lineName(i.line_id) },
    { head: 'State', cell: (i) => state(i.status) },
    { head: 'Received', cell: (i) => when(i.received_at) },
    { head: 'Parcel', cell: (i) => [i.carrier, i.tracking_number].filter(Boolean).join(' ') },
    {
      head: 'Action', cell: (i) => next[i.status] && staff.order.status !== 'cancelled' ? action('Move on', 'Goods sent in', (d) => form(
        [{ name: 'status', label: 'New state', type: 'select', value: next[i.status]!, options: ['received', 'in_work', 'ready', 'returned'].map((s) => [s, words(s)]) },
          { name: 'note', label: 'Note for staff' }, { name: 'carrier', label: 'Carrier' }, { name: 'tracking_number', label: 'Tracking number' },
          { name: 'tracking_url', label: 'Tracking link', type: 'url' }, { name: 'label_url', label: 'Label for the shopper to send with', type: 'url' }],
        'Save', async (v) => post(d, '/intake', { line: i.line_id, status: v.status, note: opt(v.note), carrier: opt(v.carrier), tracking_number: opt(v.tracking_number), tracking_url: opt(v.tracking_url), label_url: opt(v.label_url) }, 'Saved.'))) : '',
    },
  ], staff.order.intakes));
}

function returns(staff: StaffOrder, lineName: (id: string) => string): Child {
  const act = (id: string, verb: 'approve' | 'reject' | 'close' | 'receive', label: string, lines: { line_id: string }[]) =>
    action(label, `${label} the return`, (d) => form(
      [...(verb === 'receive' ? lines.map((l): Field => ({ name: l.line_id, label: `Put back in stock: ${lineName(l.line_id)}`, type: 'checkbox', value: true })) : []),
        { name: 'note', label: 'Note' }],
      label, async (v: Values) => {
        const body = verb === 'receive' ? { restock: lines.filter((l) => v[l.line_id]).map((l) => l.line_id), note: opt(v.note) } : { note: opt(v.note) };
        await write('POST', `/v1/admin/returns/${seg(id)}/${verb}`, body);
        done(d, 'Return updated.');
      }));
  return section('Returns', table('Returns', [
    { head: 'Items', cell: (r) => r.lines.map((l) => `${l.quantity} × ${lineName(l.line_id)}`).join('; ') },
    { head: 'State', cell: (r) => state(r.status) },
    {
      head: 'Action', cell: (r) => h('span', { class: 'row' },
        r.status === 'requested' ? [act(r.id, 'approve', 'Approve', r.lines), act(r.id, 'reject', 'Reject', r.lines)] : null,
        r.status === 'approved' ? act(r.id, 'receive', 'Receive', r.lines) : null,
        r.status === 'approved' || r.status === 'received' ? act(r.id, 'close', 'Close', r.lines) : null),
    },
  ], staff.order.returns));
}

function notes(staff: StaffOrder): Child {
  const id = staff.order.id;
  const box = control({ name: 'note', label: 'Add a note for staff', type: 'textarea' });
  const out = h('div', {});
  const save = pressed('Add note', async () => {
    const note = box.input.value.trim();
    if (!note) throw invalid('note', 'Write the note first.');
    await write('POST', `/v1/admin/orders/${seg(id)}/note`, { note });
    dispatchEvent(new Event('redraw'));
  }, out);
  return section('Notes', staff.notes.map((n) => h('p', { class: 'note' }, h('small', {}, when(n.created_at)), h('br'), n.note)), box.el, out, save);
}

/** The API has no history of one order, so this is what its own dates say. */
function timeline(staff: StaffOrder): Child {
  const o = staff.order;
  // Events of the same moment are listed cause first: the last number breaks the tie.
  const entries: [string | null, string, number][] = [
    [o.created_at, 'Order started', 0], [o.placed_at, 'Placed', 1], [o.completed_at, 'Completed', 4],
    [o.cancelled_at, `Cancelled${o.cancel_reason ? `: ${words(o.cancel_reason).toLowerCase()}` : ''}`, 4],
    ...o.shipments.map((s): [string, string, number] => [s.shipped_at, `Parcel sent${s.carrier ? ` by ${s.carrier}` : ''}`, 3]),
    ...o.intakes.map((i): [string | null, string, number] => [i.received_at, 'Goods received from the customer', 2]),
    ...staff.notes.map((n): [string, string, number] => [n.created_at, 'Staff note', 5]),
  ];
  const known = entries.filter((e): e is [string, string, number] => !!e[0]).sort((a, b) => Date.parse(a[0]) - Date.parse(b[0]) || a[2] - b[2]);
  return h('ol', { class: 'timeline', id: uid('t') }, known.map(([at, what]) => h('li', {}, h('time', { dateTime: at }, when(at)), ' ', what)));
}


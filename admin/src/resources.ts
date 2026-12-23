// The rest of the shop: one list and one form for every resource, taken from /openapi.json.
import { all, get, Refusal, seg, url, write, type Query } from './api.ts';
import { h, uid, type Child } from './dom.ts';
import { diff, prepare, project, resolve, schemaForm, type Schema, type Spec } from './schema.ts';
import { country, currencies, marketName, shop } from './shop.ts';
import { action, control, dialog, done, form, invalid, money, plain, problem, state, table, when, words, type Column, type Dialog } from './ui.ts';

type Row = Record<string, unknown>;

export interface Resource {
  title: string;
  /** Under /v1/admin. */
  path: string;
  /** The field of a row that names it in the path. Without one the row is written to the list itself. */
  key?: string;
  /** Query fields of a row or of the list that the item's own calls need. */
  keep?: string[];
  /** One thing, not a list. */
  single?: boolean;
}

export const RESOURCES: Record<string, Resource> = {
  products: { title: 'Products', path: 'products', key: 'handle' },
  collections: { title: 'Collections', path: 'collections', key: 'handle' },
  price_lists: { title: 'Prices', path: 'price_lists', key: 'code' },
  stock: { title: 'Stock', path: 'stock' },
  configurators: { title: 'Configurators', path: 'configurators', key: 'code' },
  attributes: { title: 'Attributes', path: 'attributes', key: 'code' },
  discounts: { title: 'Discounts', path: 'discounts', key: 'key' },
  shipping_zones: { title: 'Shipping', path: 'shipping_zones', key: 'name' },
  tax_rates: { title: 'Tax', path: 'tax_rates' },
  storefronts: { title: 'Storefronts', path: 'storefronts', key: 'code' },
  markets: { title: 'Markets', path: 'markets', key: 'code' },
  pages: { title: 'Pages', path: 'pages', key: 'handle', keep: ['storefront'] },
  menus: { title: 'Menus', path: 'menus', key: 'handle', keep: ['storefront'] },
  redirects: { title: 'Redirects', path: 'redirects', keep: ['storefront'] },
  translations: { title: 'Translations', path: 'translations' },
  locations: { title: 'Stock locations', path: 'locations', key: 'code' },
  settings: { title: 'Settings', path: 'settings', single: true },
  customers: { title: 'Customers', path: 'customers', key: 'id' },
  reviews: { title: 'Reviews', path: 'reviews' },
  returns: { title: 'Returns', path: 'returns' },
  messages: { title: 'Messages', path: 'messages' },
  webhooks: { title: 'Webhooks', path: 'webhooks', key: 'id' },
};

const base = (r: Resource) => `/v1/admin/${r.path}`;
const template = (api: Spec, r: Resource) => Object.keys(api.paths).find((p) => p.startsWith(`${base(r)}/{`) && p.endsWith('}') && p.split('/').length === 5);
const body = (api: Spec, path: string, method: string): Schema | undefined => api.paths[path]?.[method]?.requestBody?.content?.['application/json']?.schema;
const queryNames = (api: Spec, path: string, method = 'get') => (api.paths[path]?.[method]?.parameters ?? []).filter((p) => p.in === 'query' && p.name !== 'limit' && p.name !== 'cursor');

/** One value of a row, as a person reads it. */
function shownValue(name: string, value: unknown, row: Row): Child {
  if (value === null || value === undefined) return '';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (name === 'countries' && Array.isArray(value)) return value.length < 4 ? value.map((v) => country(String(v))).join(', ') : `${value.length} countries`;
  if (Array.isArray(value)) return value.every((v) => typeof v === 'string') && value.length < 5 ? value.join(', ') : String(value.length);
  if (typeof value === 'object') {
    const display = (value as Row).display;
    return typeof display === 'string' ? display : '';
  }
  const text = String(value);
  if (/_at$/.test(name)) return when(text);
  if (name === 'status' || name === 'kind') return state(text);
  if (name === 'rate_ppm') return `${Number(value) / 10000}%`;
  if (name === 'value' && row.kind === 'percent') return `${Number(value) / 100}%`;
  if (name === 'country') return country(text);
  if (name === 'market') return marketName(text);
  if ((/(amount|total)$/.test(name) || (name === 'value' && row.kind === 'amount')) && typeof row.currency === 'string' && typeof value === 'number') return money(value, row.currency);
  return text.length > 90 ? `${text.slice(0, 90)}…` : text;
}

/** List filters whose values are known: the API names them only in prose. */
const FILTERS: Record<string, string[]> = {
  'reviews.status': ['pending', 'published', 'hidden'],
  'returns.status': ['requested', 'approved', 'received', 'closed', 'rejected'],
  'messages.status': ['queued', 'sent', 'failed', 'skipped'],
  'translations.status': ['missing', 'stale', 'translated'],
  'translations.resource': ['product', 'collection', 'attribute', 'configurator', 'page', 'menu', 'discount', 'shipping_rate', 'storefront'],
  'stock.shortfall': ['true'],
};

function choices(slug: string, name: string): [string, string][] | undefined {
  if (name === 'storefront') return shop.storefronts.map((s) => [s.code, s.name]);
  if (name === 'locale') return [...new Set(shop.storefronts.flatMap((s) => s.locales ?? []))].map((l) => [l, l]);
  if (name === 'currency') return currencies().map((c) => [c, c]);
  return FILTERS[`${slug}.${name}`]?.map((v) => [v, v === 'true' ? 'Yes' : words(v)]);
}

const FIRST = ['number', 'title', 'name', 'handle', 'code', 'key', 'sku', 'email', 'from_path', 'country', 'resource', 'url'];

function columnsOf(rows: Row[], resource: Resource, linked: (row: Row) => string | null): Column<Row>[] {
  const sample = rows[0] ?? {};
  const names = Object.keys(sample).filter((n) => n !== 'id' && !/_id$/.test(n) && !/(description|markdown)$/.test(n) && rows.some((row) => {
    const v = row[n];
    return v !== null && v !== undefined && v !== '' && (typeof v !== 'object' || Array.isArray(v) || 'display' in (v as Row));
  }));
  const rank = (n: string) => { const i = FIRST.indexOf(n); return i < 0 ? FIRST.length : i; };
  names.sort((a, b) => rank(a) - rank(b));
  const chosen = names.slice(0, 7);
  if (resource.key && resource.key !== 'id' && !chosen.includes(resource.key)) chosen.unshift(resource.key);
  return chosen.map((name, i): Column<Row> => ({
    head: words(name),
    num: typeof sample[name] === 'number' && name !== 'number',
    cell: (row) => {
      const value = shownValue(name, row[name], row);
      const to = i === 0 ? linked(row) : null;
      return to ? h('a', { href: to }, value || 'Open') : value;
    },
  }));
}

export async function resourceScreen(slug: string, parts: string[], query: URLSearchParams): Promise<Child> {
  const resource = RESOURCES[slug]!;
  const api = await prepare();
  if (resource.single) return itemScreen(api, slug, resource, undefined, query);
  if (slug === 'translations' && parts.length === 3) return translationScreen(parts as [string, string, string], query);
  if (parts[0] !== undefined) return itemScreen(api, slug, resource, parts[0], query);
  return listScreen(api, slug, resource, query);
}

async function listScreen(api: Spec, slug: string, resource: Resource, query: URLSearchParams): Promise<Child> {
  const path = base(resource);
  const params = queryNames(api, path);
  const asked: Query = Object.fromEntries(params.map((p) => [p.name, query.get(p.name) ?? '']));
  if (slug === 'translations' && !asked.locale) asked.locale = await firstLocale();
  const missing = params.filter((p) => p.required && !asked[p.name]);
  const { rows, more } = missing.length ? { rows: [] as Row[], more: false } : await all<Row>(path, asked, 1000);
  const item = template(api, resource);
  const collection = !resource.key && !!api.paths[path]?.put;

  const linked = (row: Row): string | null => {
    const kept = new URLSearchParams((resource.keep ?? []).flatMap((k) => typeof row[k] === 'string' ? [[k, row[k] as string]] : []));
    if (resource.key) return `#/${slug}/${seg(String(row[resource.key]))}?${kept}`;
    if (slug === 'translations') return `#/${slug}/${seg(String(row.resource))}/${seg(String(row.key))}/${seg(String(asked.locale))}?storefront=${seg(String(row.storefront ?? ''))}`;
    if (slug === 'returns' && typeof row.order_id === 'string') return `#/orders/${seg(row.order_id)}`;
    return null;
  };
  const columns = columnsOf(rows, resource, linked);
  if (collection) columns.push({ head: 'Action', cell: (row) => h('button', { type: 'button', onclick: () => editor(api, resource, path, row, {}, 'Change') }, 'Edit') });
  if (slug === 'stock') columns.push({ head: 'Action', cell: (row) => action('Change', `Change stock of ${String(row.sku)}`, (d) => postForm(api, d, path, { sku: row.sku, location: row.location }, 'Stock changed.')) });
  if (slug === 'reviews') columns.push({ head: 'Action', cell: (row) => h('span', { class: 'row' }, ['publish', 'hide'].map((verb) => action(words(verb), `${words(verb)} this review`, (d) => form([], words(verb), async () => {
    await write('POST', `${path}/${seg(String(row.id))}/${verb}`);
    done(d, 'Review updated.');
  })))) });

  const out = h('div', {});
  const search = control({ name: 'search', label: `Search these ${resource.title.toLowerCase()}` });
  search.input.setAttribute('type', 'search');
  const draw = () => {
    const needle = search.input.value.trim().toLowerCase();
    const found = needle ? rows.filter((row) => JSON.stringify(row).toLowerCase().includes(needle)) : rows;
    out.replaceChildren(
      h('p', { class: 'hint', role: 'status' }, `${found.length}${more ? '+' : ''} ${needle ? 'found' : 'listed'}${found.length > 200 ? '; the first 200 are shown' : ''}${more ? '. Only the first 1000 are searched.' : ''}`),
      table(resource.title, columns, found.slice(0, 200), missing.length ? 'Choose what to list above.' : 'Nothing here yet.'));
  };
  search.input.addEventListener('input', draw);
  draw();

  // The list's own filters, as the API names them.
  const filters = params.length ? h('form', { class: 'filters' }, params.map((p) => {
    const id = uid();
    const options = choices(slug, p.name);
    const value = String(asked[p.name] ?? '');
    const input = options
      ? h('select', { id, name: p.name }, p.required ? null : h('option', { value: '' }, 'Any'), options.map(([v, label]) => h('option', { value: v }, label)))
      : h('input', { id, name: p.name, value });
    input.value = value;
    return h('div', { class: 'field' }, h('label', { for: id }, words(p.name)), input);
  }), h('button', { type: 'submit' }, 'Filter')) : null;
  filters?.addEventListener('submit', (event) => {
    event.preventDefault();
    const next = new URLSearchParams([...new FormData(filters)].flatMap(([k, v]) => v ? [[k, String(v)]] : []));
    location.hash = `#/${slug}?${next}`;
  });

  return [
    h('h1', { tabIndex: -1 }, resource.title),
    h('div', { class: 'actions' },
      item && api.paths[item]?.put ? h('button', { type: 'button', class: 'primary', onclick: () => create(api, slug, resource, item) }, 'New') : null,
      collection ? h('button', { type: 'button', class: 'primary', onclick: () => editor(api, resource, path, {}, {}, 'New') }, 'New') : null,
      slug === 'stock' ? action('Change stock', 'Change stock', (d) => postForm(api, d, path, {}, 'Stock changed.'), 'primary') : null),
    filters, h('div', { class: 'search' }, search.el), out,
  ];
}

async function firstLocale(): Promise<string> {
  const page = await all<{ locales?: string[] }>('/v1/admin/storefronts', {}, 100);
  // A storefront's first language is the one its texts are written in.
  return page.rows.flatMap((s) => s.locales?.slice(1) ?? [])[0] ?? page.rows[0]?.locales?.[0] ?? '';
}

/** A form for a POST, drawn from its body. */
function postForm(api: Spec, d: Dialog, path: string, value: Row, said: string, after?: (answer: unknown) => void): Child {
  return submitting(api, body(api, path, 'post')!, value, 'Save', async (data) => {
    const answer = await write('POST', path, data);
    done(d, said);
    after?.(answer);
  });
}

function submitting(api: Spec, schema: Schema, value: unknown, label: string, send: (data: unknown) => Promise<void>): HTMLElement {
  const fields = schemaForm(api, schema, value);
  const out = h('div', {});
  const button = h('button', { type: 'submit', class: 'primary' }, label);
  const el = h('form', { noValidate: true }, fields.el, out, button);
  el.addEventListener('submit', async (event) => {
    event.preventDefault();
    out.replaceChildren();
    button.disabled = true;
    try { await send(fields.read()); } catch (error) { fields.refuse(error, out); } finally { button.disabled = false; }
  });
  return el;
}

/** Shows what will change, then saves. */
function review(before: unknown, after: unknown, save: () => Promise<void>, refuse: (error: unknown) => void): void {
  const changes = diff(before, after);
  dialog('What will change', (d) => {
    if (!changes.length) return h('p', {}, 'Nothing has changed.');
    const button = h('button', { type: 'button', class: 'primary' }, 'Save');
    button.addEventListener('click', async () => {
      button.disabled = true;
      try { await save(); d.close(); } catch (error) { d.close(); refuse(error); }
    });
    return h('div', { class: 'diff' }, table('Changes', [
      { head: 'Field', cell: (c) => h('code', {}, c.path) },
      { head: 'Was', cell: (c) => c.was },
      { head: 'Will be', cell: (c) => c.now || h('em', {}, 'removed') },
    ], changes), button);
  });
}

/** Writing a row to its list, which has no item of its own to read (tax rates, redirects). */
function editor(api: Spec, resource: Resource, path: string, row: Row, extra: Row, verb: string): void {
  const schema = body(api, path, 'put')!;
  const value = project(api, schema, row) ?? {};
  const query: Query = Object.fromEntries(queryNames(api, path, 'put').map((p) => [p.name, typeof row[p.name] === 'string' ? row[p.name] as string : '']));
  Object.assign(query, extra);
  dialog(`${verb}: ${resource.title.toLowerCase()}`, (d) => {
    const remove = verb === 'Change' && api.paths[path]?.delete ? action('Delete', 'Delete this', (inner) => form([], 'Delete', async () => {
      const keys = Object.fromEntries(queryNames(api, path, 'delete').map((p) => [p.name, typeof row[p.name] === 'string' ? row[p.name] as string : '']));
      await write('DELETE', url(path, keys));
      inner.close();
      done(d, 'Deleted.');
    }, null, true), 'danger') : null;
    return h('div', {}, submitting(api, schema, value, 'Save', async (data) => {
      await write('PUT', url(path, query), data);
      done(d, 'Saved.');
    }), remove);
  });
}

function create(api: Spec, slug: string, resource: Resource, item: string): void {
  const schema = body(api, item, 'put')!;
  dialog(`New: ${resource.title.toLowerCase()}`, (d) => {
    const key = control({ name: 'key', label: words(resource.key === 'id' ? 'identifier' : resource.key!), hint: 'Its name in addresses and in the API. It cannot be changed afterwards.', required: true });
    const extras = queryNames(api, item, 'put').map((p) => {
      const options = choices(slug, p.name);
      return control({ name: p.name, label: words(p.name), type: options ? 'select' : 'text', options: options ? [['', 'Not set'], ...options] : undefined, hint: plain(p.description ?? '') });
    });
    const fields = schemaForm(api, schema, {});
    const out = h('div', {});
    const button = h('button', { type: 'submit', class: 'primary' }, 'Create');
    const el = h('form', { noValidate: true }, key.el, extras.map((e) => e.el), fields.el, out, button);
    el.addEventListener('submit', async (event) => {
      event.preventDefault();
      out.replaceChildren();
      button.disabled = true;
      try {
        const name = key.input.value.trim();
        if (!name) throw invalid('key', 'Give it a name.');
        const path = `${base(resource)}/${seg(name)}`;
        const query = Object.fromEntries(extras.map((e) => [e.input.name, e.input.value.trim()]));
        // Only "not found" leaves the name free: any other answer must not lead to a write over it.
        const taken = await get(path, query).then(() => true, (error: unknown) => {
          if (error instanceof Refusal && error.status === 404) return false;
          throw error;
        });
        if (taken) throw invalid('key', `${name} exists already. Open it to change it.`);
        const answer = await write<Row>('PUT', url(path, query), fields.read());
        d.close();
        if (typeof answer?.secret === 'string') secret(answer.secret);
        location.hash = `#/${slug}/${seg(name)}?${new URLSearchParams(Object.entries(query).filter(([, v]) => v))}`;
      } catch (error) {
        fields.refuse(error, out);
      } finally {
        button.disabled = false;
      }
    });
    return el;
  });
}

function secret(value: string): void {
  dialog('Signing secret', () => h('div', {}, h('p', {}, 'Copy it now. It is not shown again.'), h('p', {}, h('code', {}, value))));
}

async function itemScreen(api: Spec, slug: string, resource: Resource, key: string | undefined, query: URLSearchParams): Promise<Child> {
  const item = resource.single ? base(resource) : template(api, resource)!;
  const path = key === undefined ? base(resource) : `${base(resource)}/${seg(key)}`;
  const kept: Query = Object.fromEntries((resource.keep ?? []).map((k) => [k, query.get(k) ?? '']));
  const current = await get<Row>(path, kept);
  const title = resource.single ? resource.title : String(current.title ?? current.name ?? current.email ?? key);
  const put = body(api, item, 'put');
  const patch = body(api, item, 'patch');
  const schema = put ?? patch;
  const out = h('div', {});
  let editing: Child = null;
  if (schema) {
    const before = project(api, schema, current);
    const fields = schemaForm(api, schema, before);
    const el = h('form', { noValidate: true }, fields.el, out, h('button', { type: 'submit', class: 'primary' }, 'Review changes'));
    el.addEventListener('submit', (event) => {
      event.preventDefault();
      out.replaceChildren();
      let after: unknown;
      try { after = fields.read(); } catch (error) { fields.refuse(error, out); return; }
      review(before, after, async () => {
        const answer = await write<Row>(put ? 'PUT' : 'PATCH', url(path, kept), after);
        if (typeof answer?.secret === 'string') secret(answer.secret);
        dispatchEvent(new Event('redraw'));
      }, (error) => fields.refuse(error, out));
    });
    editing = el;
  }
  // What is read but not written here.
  const written = schema ? resolve(api, schema).schema.properties ?? {} : {};
  const readOnly = Object.entries(current).filter(([name, value]) => !(name in written) && value !== null && (typeof value !== 'object' || 'display' in (value as Row)));

  const codes = slug === 'discounts' ? await get<{ data: Row[]; page: { has_more: boolean } }>(`${path}/codes`, { limit: 20 }) : undefined;
  const count = Number(current.code_count ?? 0);

  return [
    resource.single ? null : h('p', { class: 'crumbs' }, h('a', { href: `#/${slug}` }, resource.title)),
    h('h1', { tabIndex: -1 }, title),
    readOnly.length ? h('dl', {}, readOnly.map(([name, value]) => h('div', {}, h('dt', {}, words(name)), h('dd', {}, shownValue(name, value, current))))) : null,
    h('div', { class: 'actions' },
      slug === 'customers' ? action('Give store credit', 'Give store credit', (d) => postForm(api, d, `${path}/credit`, {}, 'Credit recorded.')) : null,
      slug === 'discounts' ? action('Make codes', 'Make discount codes', (d) => submitting(api, body(api, `${base(resource)}/{key}/codes`, 'post')!, {}, 'Make codes', async (data) => {
        const made = await write<{ codes?: unknown[] }>('POST', `${path}/codes`, data);
        d.close();
        dialog('Codes made', () => h('pre', {}, (made.codes ?? []).map((c) => typeof c === 'string' ? c : String((c as Row).code)).join('\n')));
      })) : null,
      !resource.single && api.paths[item]?.delete ? action('Delete', `Delete ${title}`, (d) => form([], 'Delete', async () => {
        await write('DELETE', url(path, kept));
        d.close();
        location.hash = `#/${slug}`;
      }, h('p', {}, 'This cannot be undone.'), true), 'danger') : null),
    codes?.data.length ? [h('h2', {}, 'Codes'), h('ul', { class: 'codes' }, codes.data.map((c) => h('li', {}, h('code', {}, String(c.code))))),
      codes.page.has_more ? h('p', { class: 'hint' }, count > codes.data.length ? `And ${count - codes.data.length} more.` : 'And more.') : null] : null,
    editing,
  ];
}

async function translationScreen([resource, key, locale]: [string, string, string], query: URLSearchParams): Promise<Child> {
  const path = `/v1/admin/translations/${seg(resource)}/${seg(key)}/${seg(locale)}`;
  const kept = { storefront: query.get('storefront') ?? '' };
  const data = await get<{ texts: { path: string; source: string; text: string | null; status: string }[] }>(path, kept);
  const before = Object.fromEntries(data.texts.flatMap((t) => t.text === null ? [] : [[t.path, t.text]]));
  const controls = data.texts.map((t) => control({ name: t.path, label: `${words(t.path)} (${words(t.status).toLowerCase()})`, type: 'textarea', value: t.text ?? '', hint: `Original: ${t.source}` }));
  const out = h('div', {});
  const el = h('form', { noValidate: true }, controls.map((c) => c.el), out, h('button', { type: 'submit', class: 'primary' }, 'Review changes'));
  el.addEventListener('submit', (event) => {
    event.preventDefault();
    out.replaceChildren();
    // The write replaces every field, so all of them are sent.
    const fields = Object.fromEntries(controls.flatMap((c) => c.input.value ? [[c.input.name, c.input.value]] : []));
    review(before, fields, async () => {
      await write('PUT', url(path, kept), { fields });
      dispatchEvent(new Event('redraw'));
    }, (error) => out.replaceChildren(problem(error)));
  });
  return [
    h('p', { class: 'crumbs' }, h('a', { href: `#/translations?locale=${seg(locale)}` }, 'Translations')),
    h('h1', { tabIndex: -1 }, `${words(resource)} ${key} in ${locale}`),
    el,
  ];
}

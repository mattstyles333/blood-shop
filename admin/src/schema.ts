// Forms made from the server's own /openapi.json: a new field of the API needs nothing here.
import { Refusal } from './api.ts';
import { add, h, uid, type Child } from './dom.ts';
import { control, invalid, problem, words, type Field } from './ui.ts';

export interface Schema {
  $ref?: string; type?: string | string[]; enum?: unknown[]; description?: string;
  properties?: Record<string, Schema>; required?: string[]; items?: Schema;
  additionalProperties?: Schema | boolean; anyOf?: Schema[]; oneOf?: Schema[]; allOf?: Schema[];
}
interface Operation { parameters?: { name: string; in: string; required?: boolean; description?: string }[]; requestBody?: { content?: Record<string, { schema?: Schema }> }; responses: Record<string, { content?: Record<string, { schema?: Schema }> }> }
export interface Spec { paths: Record<string, Record<string, Operation>>; components: { schemas: Record<string, Schema> } }

let loading: Promise<Spec> | undefined;
export function spec(): Promise<Spec> {
  loading ??= fetch('/openapi.json', { credentials: 'omit' }).then((r) => {
    if (!r.ok) throw new Error(`The API description could not be read (${r.status}).`);
    return r.json() as Promise<Spec>;
  }).catch((error: unknown) => { loading = undefined; throw error; });
  return loading;
}

interface Resolved { schema: Schema; nullable: boolean; description: string }

/** Follows references and takes "or null" apart. */
export function resolve(api: Spec, given: Schema): Resolved {
  let schema = given;
  let nullable = false;
  let description = given.description ?? '';
  for (let step = 0; step < 8; step++) {
    if (schema.$ref) schema = api.components.schemas[schema.$ref.split('/').pop()!] ?? {};
    else if (schema.allOf?.length === 1) schema = schema.allOf[0]!;
    else {
      const options = schema.anyOf ?? schema.oneOf;
      const real = options?.filter((o) => o.type !== 'null');
      if (options && real?.length === 1) { nullable ||= real.length < options.length; schema = real[0]!; }
      else break;
    }
    description ||= schema.description ?? '';
  }
  if (Array.isArray(schema.type)) {
    nullable ||= schema.type.includes('null');
    schema = { ...schema, type: schema.type.find((t) => t !== 'null')! };
  }
  return { schema, nullable, description: description || (schema.description ?? '') };
}

const isObject = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);

/** What was read, in the shape the write takes: fields the write does not know are left out. */
export function project(api: Spec, given: Schema, value: unknown): unknown {
  const { schema, nullable } = resolve(api, given);
  if (value === null || value === undefined) return nullable ? value : undefined;
  if (schema.properties && isObject(value)) {
    const out: Record<string, unknown> = {};
    for (const [name, child] of Object.entries(schema.properties)) {
      const kept = project(api, child, value[name]);
      if (kept !== undefined) out[name] = kept;
    }
    return out;
  }
  if (schema.type === 'array' && Array.isArray(value)) return value.map((v) => project(api, schema.items ?? {}, v));
  // Money is read with its currency and words; it is written as minor units.
  if (schema.type === 'integer' && isObject(value) && typeof value.amount === 'number') return value.amount;
  return value;
}

interface Node_ { el: HTMLElement; read: () => unknown }
interface Scope { api: Spec; errors: Map<string, (message: string) => void>; openers: Map<string, () => void> }

const LONG = /(description|body|html|markdown|text|note|message|content)$/;

function leaf(scope: Scope, path: string, field: Field, parse: (text: string, checked: boolean) => unknown): Node_ {
  const c = control(field);
  scope.errors.set(path, (message) => { c.error(message); c.input.focus(); });
  return { el: c.el, read: () => parse(c.input.value, c.input instanceof HTMLInputElement && c.input.checked) };
}

function group(label: string, hint: string, ...children: Child[]): HTMLFieldSetElement {
  return h('fieldset', {}, h('legend', {}, label), hint ? h('small', {}, hint) : null, children);
}

function json(scope: Scope, path: string, label: string, hint: string, value: unknown): Node_ {
  const text = value === undefined ? '' : JSON.stringify(value, null, 2);
  return leaf(scope, path, { name: path, label, type: 'textarea', value: text, hint: `${hint} Written as JSON.`.trim() }, (now) => {
    if (!now.trim()) return undefined;
    try { return JSON.parse(now) as unknown; } catch { throw invalid(path, `${label} is not valid JSON.`); }
  });
}

function node(scope: Scope, given: Schema, value: unknown, path: string, label: string, required: boolean, depth: number, note = ''): Node_ {
  const { schema, nullable, description } = resolve(scope.api, given);
  const hint = note || description;
  const optional = !required || nullable;
  if (depth > 5) return json(scope, path, label, hint, value);

  if (schema.enum) {
    const values = schema.enum.filter((v) => v !== null).map(String);
    const options: [string, string][] = values.map((v) => [v, words(v)]);
    if (optional || value === undefined) options.unshift(['', optional ? 'Not set' : 'Choose']);
    return leaf(scope, path, { name: path, label, type: 'select', options, value: String(value ?? ''), hint }, (now) => now === '' ? undefined : now);
  }
  if (schema.type === 'boolean') {
    if (!optional) return leaf(scope, path, { name: path, label, type: 'checkbox', value: value === true, hint }, (_, on) => on);
    return leaf(scope, path, { name: path, label, type: 'select', options: [['', 'Not set'], ['true', 'Yes'], ['false', 'No']], value: value === undefined || value === null ? '' : String(value), hint },
      (now) => now === '' ? (value === null ? null : undefined) : now === 'true');
  }
  if (schema.type === 'integer' || schema.type === 'number') {
    const units = /(amount|price|min_subtotal|credit_limit)/.test(path) ? ' In minor units: 1250 is 12.50.' : '';
    return leaf(scope, path, { name: path, label, type: 'text', value: typeof value === 'number' ? value : '', hint: `${hint}${units}`.trim(), required: !optional }, (now) => {
      if (!now.trim()) return value === null ? null : undefined;
      const number = Number(now);
      if (!Number.isFinite(number) || (schema.type === 'integer' && !Number.isInteger(number))) throw invalid(path, `${label} must be a ${schema.type === 'integer' ? 'whole ' : ''}number.`);
      return number;
    });
  }
  if (schema.type === 'string') {
    const long = LONG.test(path) || (typeof value === 'string' && (value.includes('\n') || value.length > 80));
    // A line break typed in a box comes back as \n, whatever was stored.
    return leaf(scope, path, { name: path, label, type: long ? 'textarea' : 'text', value: typeof value === 'string' ? value : '', hint, required: !optional }, (now) => {
      if (typeof value === 'string' && now === value.replaceAll('\r\n', '\n')) return value;
      if (now !== '') return now;
      if (value === null) return null;
      return required && !nullable ? '' : undefined;
    });
  }
  if (schema.type === 'array' && schema.items) {
    const item = resolve(scope.api, schema.items).schema;
    if (item.type === 'string' || item.type === 'integer' || item.enum) {
      const list = Array.isArray(value) ? value : [];
      const allowed = item.enum ? ` One of: ${item.enum.join(', ')}.` : '';
      return leaf(scope, path, { name: path, label, type: 'textarea', value: list.join('\n'), hint: `${hint} One per line.${allowed}`.trim() }, (now) => {
        const lines = now.split('\n').map((l) => l.trim()).filter(Boolean);
        if (!lines.length) return value === undefined || value === null ? value : [];
        if (item.type !== 'integer') return lines;
        return lines.map((l) => { const n = Number(l); if (!Number.isInteger(n)) throw invalid(path, `${label}: ${l} is not a whole number.`); return n; });
      });
    }
    if (item.properties) return items(scope, schema.items, value, path, label, hint, depth);
  }
  if (schema.properties) {
    if ((value === undefined || value === null) && optional) {
      let child: Node_ | undefined;
      const box = h('div', {});
      const open = () => {
        if (child) return;
        child = node(scope, schema, {}, path, label, true, depth);
        box.replaceChildren(child.el);
      };
      box.append(h('button', { type: 'button', onclick: open }, `Add ${label.toLowerCase()}`));
      scope.openers.set(path, open);
      return { el: h('div', { class: 'field' }, box), read: () => child ? child.read() : value };
    }
    const from = isObject(value) ? value : {};
    const needed = new Set(schema.required ?? []);
    const children = Object.entries(schema.properties).map(([name, s]): [string, Node_] =>
      [name, node(scope, s, from[name], path ? `${path}.${name}` : name, words(name), needed.has(name), depth + 1)]);
    const read = () => {
      const out: Record<string, unknown> = {};
      for (const [name, child] of children) {
        const now = child.read();
        if (now !== undefined) out[name] = now;
      }
      return out;
    };
    const el = path ? group(label, hint, children.map(([, c]) => c.el)) : h('div', {}, children.map(([, c]) => c.el));
    if (path) scope.errors.set(path, (message) => el.prepend(problem(new Error(message))));
    return { el, read };
  }
  return json(scope, path, label, hint, value);
}

/** A list of objects. An item is drawn when it is opened; one never opened is sent as it was read. */
function items(scope: Scope, schema: Schema, value: unknown, path: string, label: string, hint: string, depth: number): Node_ {
  interface Item { el: HTMLDetailsElement; value: unknown; child?: Node_; path: string }
  let serial = 0;
  let list: Item[] = [];
  const box = h('div', {});
  const make = (from: unknown): Item => {
    const at = `${path}[${serial++}]`;
    const name = isObject(from) ? ['title', 'name', 'label', 'sku', 'code', 'id', 'url', 'value', 'locale', 'country'].map((k) => from[k]).find((v) => typeof v === 'string' && v) : '';
    const summary = h('summary', {}, name ? String(name) : `New ${label.toLowerCase()}`);
    const el = h('details', {}, summary);
    const item: Item = { el, value: from, path: at };
    const open = () => {
      el.open = true;
      if (item.child) return;
      item.child = node(scope, schema, item.value, at, `${label} ${serial}`, true, depth + 1);
      add(el, [item.child.el, h('button', { type: 'button', class: 'danger', onclick: () => {
        list = list.filter((i) => i !== item);
        el.remove();
        adder.focus();
      } }, 'Remove')]);
    };
    el.addEventListener('toggle', () => { if (el.open) open(); });
    scope.openers.set(at, open);
    return item;
  };
  const adder = h('button', { type: 'button', onclick: () => {
    const item = make({});
    list.push(item);
    box.append(item.el);
    item.el.open = true;
    item.el.querySelector('summary')!.focus();
  } }, `Add to ${label.toLowerCase()}`);
  list = (Array.isArray(value) ? value : []).map(make);
  box.append(...list.map((i) => i.el));
  const el = group(`${label} (${list.length})`, hint, box, adder);
  scope.errors.set(path, (message) => el.prepend(problem(new Error(message))));
  return {
    el,
    read: () => !list.length && (value === undefined || value === null) ? value : list.map((i) => i.child ? i.child.read() : i.value),
  };
}

export interface SchemaForm { el: HTMLElement; read: () => unknown; refuse: (error: unknown, out: HTMLElement) => void }

export function schemaForm(api: Spec, schema: Schema, value: unknown): SchemaForm {
  const scope: Scope = { api, errors: new Map(), openers: new Map() };
  const root = node(scope, schema, value, '', '', true, 0);
  const el = h('div', { id: uid('form') }, root.el);
  return {
    el,
    // Reading again takes the last refusal off the fields.
    read() {
      el.querySelectorAll('small.error').forEach((e) => { e.textContent = ''; });
      el.querySelectorAll('[aria-invalid]').forEach((e) => e.removeAttribute('aria-invalid'));
      el.querySelectorAll('.problem').forEach((e) => e.remove());
      return root.read();
    },
    // A refused field is shown at its control, opening what holds it.
    refuse(error, out) {
      if (!(error instanceof Refusal)) { out.replaceChildren(problem(error)); return; }
      const left = error.fields.filter((f) => {
        const chain: string[] = [];
        for (let part = f.path; part; part = part.replace(/(\.[^.[\]]+|\[[^\]]*\]|^[^.[\]]+)$/, '')) chain.unshift(part);
        chain.forEach((part) => scope.openers.get(part)?.());
        const show = scope.errors.get(f.path);
        show?.(f.message);
        return !show;
      });
      out.replaceChildren(problem(Object.assign(new Refusal(error.status, error), { fields: left })));
    },
  };
}

function flatten(value: unknown, path: string, out: Map<string, string>): void {
  if (Array.isArray(value) && value.some((v) => v && typeof v === 'object')) value.forEach((v, i) => flatten(v, `${path}[${i}]`, out));
  else if (isObject(value)) for (const [k, v] of Object.entries(value)) flatten(v, path ? `${path}.${k}` : k, out);
  else if (value !== undefined && value !== null) out.set(path, typeof value === 'string' ? value : JSON.stringify(value));
}

/** What will change, field by field. */
export function diff(before: unknown, after: unknown): { path: string; was: string; now: string }[] {
  const a = new Map<string, string>();
  const b = new Map<string, string>();
  flatten(before, '', a);
  flatten(after, '', b);
  return [...new Set([...a.keys(), ...b.keys()])].filter((k) => a.get(k) !== b.get(k)).map((path) => ({ path, was: a.get(path) ?? '', now: b.get(path) ?? '' }));
}

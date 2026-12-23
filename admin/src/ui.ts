// The pieces every screen is made of: money, words, tables, forms that show refusals, dialogs.
import { Refusal } from './api.ts';
import { add, announce, h, uid, type Child } from './dom.ts';

export const words = (code: string): string => (code.charAt(0).toUpperCase() + code.slice(1)).replaceAll('_', ' ');

export const decimals = (currency: string): number =>
  new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2;

/** Minor units as a person reads them. */
export function money(amount: number | null | undefined, currency: string): string {
  if (amount === null || amount === undefined) return '';
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency }).format(amount / 10 ** decimals(currency));
}

export interface Money { amount: number; currency: string; display: string }
export const shown = (value: Money | null | undefined): string => value?.display ?? '';

/** `12.50` typed by a person as minor units; NaN when it is not an amount of that currency. */
export function minor(text: string, currency: string): number {
  const places = decimals(currency);
  const match = /^(\d+)(?:\.(\d*))?$/.exec(text.trim().replaceAll(',', ''));
  if (!match || (match[2] ?? '').length > places) return NaN;
  return Number(match[1] + (match[2] ?? '').padEnd(places, '0'));
}

export const major = (amount: number, currency: string): string => (amount / 10 ** decimals(currency)).toFixed(decimals(currency));

export const when = (text: string | null | undefined): string => {
  if (!text) return '';
  const date = new Date(text);
  return isNaN(date.getTime()) ? text : date.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
};

const TONE: Record<string, string> = {
  stock_short: 'bad', amount_mismatch: 'bad', late_payment: 'bad', awaiting_confirmation: 'warn', pending_payment: 'warn',
  unpaid: 'warn', open: 'warn', requested: 'warn', applied: 'warn', pending: 'warn', failed: 'bad', cancelled: 'muted',
  completed: 'good', paid: 'good', shipped: 'good', approved: 'good', active: 'good', accepted: 'good', answered: 'good',
};
/** A state as words; colour only repeats what the words say. */
export const state = (code: string | null | undefined): Child =>
  code ? h('span', { class: `state ${TONE[code] ?? ''}` }, words(code)) : null;

export interface Column<T> { head: string; cell: (row: T) => Child; num?: boolean }
export function table<T>(label: string, columns: Column<T>[], rows: T[], empty = 'Nothing here yet.'): HTMLElement {
  if (!rows.length) return h('p', { class: 'empty' }, empty);
  return h('div', { class: 'scroll', tabIndex: 0, role: 'group', 'aria-label': label },
    h('table', {},
      h('caption', { class: 'sr' }, label),
      h('thead', {}, h('tr', {}, columns.map((c) => h('th', { scope: 'col', class: c.num ? 'num' : '' }, c.head)))),
      h('tbody', {}, rows.map((row) => h('tr', {}, columns.map((c) => h('td', { class: c.num ? 'num' : '', 'data-head': c.head }, c.cell(row))))))));
}

export const section = (title: string, ...children: Child[]): HTMLElement => {
  const id = uid('s');
  return h('section', { 'aria-labelledby': id }, h('h2', { id }, title), children);
};

export const facts = (pairs: [string, Child][]): HTMLElement =>
  h('dl', {}, pairs.filter(([, v]) => v !== '' && v !== null && v !== undefined && v !== false).map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v))));

/** The API's words without the marks it puts around names. */
export const plain = (text: string): string => text.replaceAll('`', '');

/** The server's refusal where it happened, with its own words. */
export function problem(error: unknown): HTMLElement {
  const box = h('div', { class: 'problem', role: 'alert' });
  if (error instanceof Refusal) {
    add(box, [h('strong', {}, plain(error.detail)), error.fix ? h('p', {}, plain(error.fix)) : null,
      error.fields.length ? h('ul', {}, error.fields.map((f) => h('li', {}, h('code', {}, f.path || f.code), ' ', plain(f.message)))) : null]);
  } else {
    add(box, [h('strong', {}, error instanceof Error ? error.message : String(error))]);
  }
  return box;
}

export interface Field {
  name: string;
  label: string;
  type?: 'text' | 'number' | 'textarea' | 'select' | 'checkbox' | 'money' | 'email' | 'url' | 'datetime';
  value?: string | number | boolean;
  options?: [string, string][];
  hint?: string;
  required?: boolean;
  currency?: string;
}

export interface Control { el: HTMLElement; input: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement; error: (message: string) => void }

export function control(field: Field): Control {
  const id = uid();
  const hint = field.hint ? h('small', { id: `${id}h` }, field.hint) : null;
  const complaint = h('small', { class: 'error', id: `${id}e` });
  const shared = { id, name: field.name, required: field.required ?? false, 'aria-describedby': `${hint ? `${id}h ` : ''}${id}e` };
  let input: Control['input'];
  if (field.type === 'select') {
    input = h('select', shared, (field.options ?? []).map(([value, label]) => h('option', { value }, label)));
    input.value = String(field.value ?? field.options?.[0]?.[0] ?? '');
  } else if (field.type === 'textarea') {
    input = h('textarea', { ...shared, rows: 3, value: String(field.value ?? '') });
  } else if (field.type === 'checkbox') {
    input = h('input', { ...shared, type: 'checkbox', checked: field.value === true });
  } else {
    const type = field.type === 'number' ? 'number' : field.type === 'email' ? 'email' : field.type === 'url' ? 'url' : field.type === 'datetime' ? 'datetime-local' : 'text';
    input = h('input', { ...shared, type, value: String(field.value ?? ''), inputMode: field.type === 'money' ? 'decimal' : undefined });
  }
  const label = h('label', { for: id }, field.label, field.type === 'money' && field.currency ? ` (${field.currency})` : '');
  const el = field.type === 'checkbox'
    ? h('div', { class: 'field check' }, input, label, hint, complaint)
    : h('div', { class: 'field' }, label, input, hint, complaint);
  return {
    el, input,
    error(message) {
      complaint.textContent = plain(message);
      if (message) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
    },
  };
}

export type Values = Record<string, string | boolean>;

/**
 * A form with its own refusals. A field problem of the server goes under the field whose name is
 * its path; the rest stays above the button.
 */
export function form(fields: Field[], submit: string, send: (values: Values) => Promise<void>, extra: Child = null, danger = false): HTMLFormElement {
  const controls = fields.map(control);
  const out = h('div', {});
  const button = h('button', { type: 'submit', class: danger ? 'danger' : 'primary' }, submit);
  const el = h('form', { noValidate: true }, extra, controls.map((c) => c.el), out, button);
  el.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (button.disabled) return;
    out.replaceChildren();
    controls.forEach((c) => c.error(''));
    const values: Values = {};
    for (const c of controls) values[c.input.name] = c.input instanceof HTMLInputElement && c.input.type === 'checkbox' ? c.input.checked : c.input.value.trim();
    button.disabled = true;
    try {
      await send(values);
    } catch (error) {
      let rest = error;
      if (error instanceof Refusal) {
        const left = error.fields.filter((f) => {
          const c = controls.find((c) => c.input.name === f.path);
          c?.error(f.message);
          return !c;
        });
        rest = Object.assign(new Refusal(error.status, error), { fields: left });
      }
      out.replaceChildren(problem(rest));
      const bad = controls.find((c) => c.input.getAttribute('aria-invalid'));
      bad?.input.focus();
    } finally {
      button.disabled = false;
    }
  });
  return el;
}

/** A local refusal of the console itself: a value it cannot send. */
export function invalid(path: string, message: string): Refusal {
  return new Refusal(422, { detail: message, fields: [{ path, code: 'invalid', message }] });
}

export function amountOf(values: Values, name: string, currency: string): number {
  const amount = minor(String(values[name]), currency);
  if (isNaN(amount)) throw invalid(name, `Write an amount in ${currency}, like ${major(1250, currency)}.`);
  return amount;
}

export const opt = (value: string | boolean | undefined): string | undefined => (typeof value === 'string' && value !== '' ? value : undefined);

export interface Dialog { close: () => void }
export function dialog(title: string, body: (d: Dialog) => Child): Dialog {
  const id = uid('d');
  const opener = document.activeElement as HTMLElement | null;
  const el = h('dialog', { 'aria-labelledby': id });
  const api: Dialog = { close: () => el.close() };
  add(el, [h('header', {}, h('h2', { id }, title), h('button', { type: 'button', class: 'quiet', onclick: api.close }, 'Close')), body(api)]);
  el.addEventListener('close', () => { el.remove(); if (opener?.isConnected) opener.focus(); else document.getElementById('main')?.focus(); });
  document.body.appendChild(el);
  el.showModal();
  return api;
}

/** A button that opens a form in a dialog; when it is done the screen is drawn again. */
export function action(label: string, title: string, body: (d: Dialog) => Child, style = ''): HTMLButtonElement {
  return h('button', { type: 'button', class: style, onclick: () => dialog(title, body) }, label);
}

export function done(d: Dialog, message: string): void {
  d.close();
  announce(message);
  dispatchEvent(new Event('redraw'));
}

export function pressed(label: string, run: () => Promise<void>, out: HTMLElement, style = ''): HTMLButtonElement {
  const button = h('button', { type: 'button', class: style }, label);
  button.addEventListener('click', async () => {
    button.disabled = true;
    out.replaceChildren();
    try { await run(); } catch (error) { out.replaceChildren(problem(error)); } finally { button.disabled = false; }
  });
  return button;
}

// The only way the console talks: the public API under /v1, with the key of this browser session.
const KEY = 'bloodshop.key';

export const session = {
  get key(): string { return sessionStorage.getItem(KEY) ?? ''; },
  set key(value: string) { sessionStorage.setItem(KEY, value); },
  end(): void { sessionStorage.removeItem(KEY); },
};

export interface FieldProblem { path: string; code: string; message: string }

/** A refusal, in the server's own words. */
export class Refusal extends Error {
  status: number;
  code: string;
  detail: string;
  fix: string;
  fields: FieldProblem[];
  constructor(status: number, body: { code?: string; detail?: string; title?: string; fix?: string; fields?: FieldProblem[] }) {
    super(body.detail ?? body.title ?? `The server answered ${status}.`);
    this.status = status;
    this.code = body.code ?? '';
    this.detail = this.message;
    this.fix = body.fix ?? '';
    this.fields = body.fields ?? [];
  }
}

export interface Page<T> { data: T[]; page: { next_cursor: string | null; has_more: boolean; total?: number | null } }

export type Query = Record<string, string | number | boolean | undefined>;

export function url(path: string, query: Query = {}): string {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(query)) if (value !== undefined && value !== '') params.set(name, String(value));
  const text = params.toString();
  return text ? `${path}?${text}` : path;
}

export async function send(method: string, path: string, body?: unknown, idempotencyKey?: string): Promise<Response> {
  const headers: Record<string, string> = { Authorization: `Bearer ${session.key}` };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;
  let answer: Response;
  try {
    answer = await fetch(path, { method, headers, body: body === undefined ? null : JSON.stringify(body), cache: 'no-store', credentials: 'omit' });
  } catch {
    throw new Refusal(0, { detail: 'The server did not answer.', fix: 'Check the connection, then try again. A repeated action is not done twice.' });
  }
  if (answer.ok) return answer;
  const problem = await answer.json().catch(() => ({})) as ConstructorParameters<typeof Refusal>[1];
  if (answer.status === 401) {
    session.end();
    dispatchEvent(new Event('signed-out'));
  }
  throw new Refusal(answer.status, problem);
}

export async function get<T>(path: string, query: Query = {}): Promise<T> {
  return await (await send('GET', url(path, query))).json() as T;
}

const pending = new Map<string, string>();

/**
 * A write. A POST carries an Idempotency-Key that stays the same until the server answers, so
 * pressing again after a lost reply does not do the thing twice.
 */
export async function write<T>(method: 'POST' | 'PUT' | 'PATCH' | 'DELETE', path: string, body?: unknown): Promise<T> {
  const signature = `${method} ${path} ${JSON.stringify(body ?? null)}`;
  let key: string | undefined;
  if (method === 'POST') {
    key = pending.get(signature) ?? crypto.randomUUID();
    pending.set(signature, key);
  }
  try {
    const answer = await send(method, path, body, key);
    pending.delete(signature);
    const text = await answer.text();
    return (text ? JSON.parse(text) : null) as T;
  } catch (error) {
    // "Still working on it" and "too often" are not answers: the same key goes again.
    const unsettled = error instanceof Refusal && (error.code === 'idempotency_in_flight' || error.code === 'rate_limited' || error.status === 429);
    if (error instanceof Refusal && error.status !== 0 && error.status < 500 && !unsettled) pending.delete(signature);
    throw error;
  }
}

/** Every page of a list, up to `most` rows. */
export async function all<T>(path: string, query: Query = {}, most = 500): Promise<{ rows: T[]; more: boolean }> {
  const rows: T[] = [];
  let cursor: string | undefined;
  for (;;) {
    const page: Page<T> = await get<Page<T>>(path, { ...query, limit: 100, cursor });
    rows.push(...page.data);
    cursor = page.page.next_cursor ?? undefined;
    if (!cursor || rows.length >= most) return { rows, more: !!cursor };
  }
}

export const seg = encodeURIComponent;

/**
 * Changes made while there is no engine (not fetched yet, or it cannot run): one request at a
 * time, answered by the server. A repeat keeps its key and body.
 */
import { type Answer, type Ask, random } from "./net.ts";

export type Job =
  | { kind: "read" }
  | { kind: "add"; line: Record<string, unknown>; units: number }
  | { kind: "qty"; line: string; quantity: number }
  | { kind: "remove"; line: string }
  | { kind: "code"; add?: string; remove?: string }
  | { kind: "credit"; on: boolean };

export interface Simple {
  push(job: Job): void;
  /** Nothing waits and nothing is in the air. */
  idle(): boolean;
  /** Adds no reply holds yet: `[id, earlier ids, sku, variant, quantity]`. */
  pending(): [string, string[], string | null, string | null, number][];
}

export interface Carrier {
  ask: Ask;
  cart(): any;
  id(): string | null;
  /** The body of `carts.create` around these lines. */
  create(lines: unknown[]): Record<string, unknown>;
  /** A reply that answers with a cart. */
  took(body: any, job: Job): void;
  refused(problem: any, job: Job): void;
  /** No reply: it will be sent again. */
  waiting(): void;
  drained(): void;
  /** The cart is an order or gone: the next add makes a new one. */
  forget(): void;
}

const WAITS = ["idempotency_in_flight", "rate_limited", "unavailable", "payment_in_progress"];

export function simple(carrier: Carrier): Simple {
  const jobs: Job[] = [];
  let busy = false;
  /** The job whose answer is in: it no longer counts as waiting. */
  let answered: Job | undefined;
  let wake: (() => void) | undefined;
  addEventListener("online", () => wake?.());

  const request = (job: Job): [string, string, string?] | null => {
    const id = carrier.id();
    const cart = carrier.cart();
    const version = cart?.version;
    if (job.kind === "add") {
      return id
        ? ["POST", `/v1/carts/${id}/lines`, JSON.stringify({ version, lines: [job.line] })]
        : ["POST", "/v1/carts", JSON.stringify(carrier.create([job.line]))];
    }
    if (!id) return null;
    if (job.kind === "read") return ["GET", `/v1/carts/${id}`];
    const line = `/v1/carts/${id}/lines/`;
    if (job.kind === "qty") return ["PATCH", line + job.line, JSON.stringify({ version, quantity: job.quantity })];
    if (job.kind === "remove") return ["DELETE", line + job.line, JSON.stringify({ version })];
    if (job.kind === "credit") return ["PATCH", `/v1/carts/${id}`, JSON.stringify({ version, use_credit: job.on })];
    const typed: string[] = (cart?.discounts ?? [])
      .filter((d: any) => d.source === "typed" && d.code && d.code !== job.remove && d.code !== job.add)
      .map((d: any) => d.code);
    if (job.add) typed.push(job.add);
    return ["PATCH", `/v1/carts/${id}`, JSON.stringify({ version, discount_codes: typed })];
  };

  const send = async (job: Job): Promise<void> => {
    // An order waiting for payment is ended before the basket changes.
    const open = carrier.cart()?.open_order;
    if (open && job.kind !== "read") {
      const reply = await carrier.ask("POST", `/v1/carts/${carrier.id()}/reopen?include=pricing,drawer`, JSON.stringify({ order_id: open.id }), random());
      if (reply.body?.cart) carrier.took(reply.body.cart, { kind: "read" });
    }
    let made = request(job);
    let key = random();
    let wait = 1000;
    for (let read = 0; made; ) {
      const [method, path, body] = made;
      const answer: Answer = await carrier.ask(method, `${path}?include=pricing,drawer`, body, method === "GET" ? null : key);
      const code: string = answer.body?.code ?? "";
      if (answer.status >= 200 && answer.status < 300 && answer.body) {
        answered = job;
        return carrier.took(answer.body, job);
      }
      if (code === "cart_completed" || (answer.status === 404 && job.kind === "add" && carrier.id())) {
        carrier.forget();
        made = request(job);
        key = random();
        if (made) continue;
        return;
      }
      if (answer.status === 409 && code === "version" && read++ < 3) {
        const now = await carrier.ask("GET", `/v1/carts/${carrier.id()}?include=pricing,drawer`);
        if (now.status === 200 && now.body) {
          carrier.took(now.body, { kind: "read" });
          made = request(job);
          key = random();
          continue;
        }
      } else if (answer.status >= 400 && answer.status < 500 && !WAITS.includes(code)) {
        answered = job;
        return carrier.refused(answer.body ?? { status: answer.status }, job);
      }
      carrier.waiting();
      await new Promise<void>((done) => {
        wake = done;
        setTimeout(done, wait);
      });
      wait = Math.min(wait * 2, 15000);
    }
  };

  const run = async () => {
    if (busy) return;
    busy = true;
    while (jobs.length) {
      await send(jobs[0]!);
      jobs.shift();
    }
    busy = false;
    carrier.drained();
  };

  return {
    push(job) {
      // A later number for the same line replaces one still unsent.
      if (job.kind === "qty") {
        const at = jobs.findIndex((other, i) => i > 0 && other.kind === "qty" && other.line === job.line);
        if (at > 0) jobs.splice(at, 1);
      }
      jobs.push(job);
      void run();
    },
    idle: () => !busy && jobs.length === 0,
    pending: () =>
      jobs.flatMap((job, i) =>
        job.kind === "add" && job !== answered
          ? [[`p${i}`, [], (job.line["sku"] as string) ?? null, (job.line["variant"] as string) ?? null, job.units] as [string, string[], string | null, string | null, number]]
          : [],
      ),
  };
}


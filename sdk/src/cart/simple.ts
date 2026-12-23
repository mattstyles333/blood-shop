/**
 * Changes made while there is no engine (not fetched yet, or it cannot run): one request at a
 * time, answered by the server. A repeat keeps its key and body.
 */
import { type Answer, type Ask, random } from "./net.ts";

export type Job =
  | { kind: "read" }
  | { kind: "reopen" }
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
  /** The kept id: another tab may have changed it since. */
  current(): string | null;
  /** The body of `carts.create` around these lines. */
  create(lines: unknown[]): Record<string, unknown>;
  /** A reply that answers with a cart. */
  took(body: any, job: Job): void;
  refused(problem: any, job: Job): void;
  /** No reply: it will be sent again. */
  waiting(): void;
  drained(): void;
  /** A reply said yes and cannot be read. */
  unreadable(): void;
  /** The cart is gone: the next add makes a new one. */
  forget(): void;
  /** The cart's order is placed: it is said, and the next add makes a new cart. */
  placed(order: unknown): void;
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
    // Ended before anything is made: see `send`.
    if (job.kind === "reopen") return null;
    const line = `/v1/carts/${id}/lines/`;
    if (job.kind === "qty") return ["PATCH", line + job.line, JSON.stringify({ version, quantity: job.quantity })];
    if (job.kind === "remove") return ["DELETE", `${line}${job.line}?version=${version}`, ""];
    if (job.kind === "credit") return ["PATCH", `/v1/carts/${id}`, JSON.stringify({ version, use_credit: job.on })];
    const typed: string[] = (cart?.discounts ?? [])
      .filter((d: any) => d.source === "typed" && d.code && d.code !== job.remove && d.code !== job.add)
      .map((d: any) => d.code);
    if (job.add) typed.push(job.add);
    return ["PATCH", `/v1/carts/${id}`, JSON.stringify({ version, discount_codes: typed })];
  };

  const read = (): Promise<Answer> => carrier.ask("GET", `/v1/carts/${carrier.id()}?include=pricing,drawer`);

  const send = async (job: Job): Promise<void> => {
    /** Kept, with its key, for as long as the same thing is to be sent. */
    let made: [string, string, string?] | null | undefined;
    let key = "";
    let wait = 1000;
    let reads = 0;
    const pause = async () => {
      carrier.waiting();
      await new Promise<void>((done) => {
        wake = done;
        setTimeout(done, wait);
      });
      wait = Math.min(wait * 2, 15000);
    };
    for (;;) {
      // An order waiting for payment is ended first. Until it has, the basket is not changed.
      const open = job.kind === "read" ? null : carrier.cart()?.open_order;
      if (open) {
        const reply = await carrier.ask("POST", `/v1/carts/${carrier.id()}/reopen?include=pricing,drawer`, JSON.stringify({ order: open.id }), random());
        const { status, code, cart, order } = reply.body ?? {};
        if (status === "paid" || code === "order_fixed") {
          // Which order was paid is for the cart to say: the one reopened may be older.
          const now = await read();
          carrier.placed(now.body?.placed ?? cart?.placed ?? { order_id: order?.id ?? open.id });
        }
        else if (status === "open" && cart) carrier.took(reply.body.cart, job.kind === "reopen" ? job : { kind: "read" });
        // Not sure yet, no reply, or a fault that passes: the same again, later.
        else if (status === "pending" || reply.status < 200 || reply.status >= 500 || WAITS.includes(code)) await pause();
        else if (reply.status === 404) carrier.forget();
        else if (reply.status < 300) {
          jobs.length = 0;
          return carrier.unreadable();
        } else {
          answered = job;
          return carrier.refused(reply.body ?? { status: reply.status }, job);
        }
        made = undefined;
        continue;
      }
      if (made === undefined) {
        made = request(job);
        key = random();
      }
      if (!made) return;
      const [method, path, body] = made;
      const was = carrier.current();
      const answer: Answer = await carrier.ask(method, `${path}${path.includes("?") ? "&" : "?"}include=pricing,drawer`, body, method === "GET" ? null : key);
      // Another tab has changed baskets meanwhile: this reply is of no use. An add goes to the new one.
      if (answer.status && carrier.current() !== was) {
        if (job.kind !== "add") return;
        made = undefined;
        continue;
      }
      const code: string = answer.body?.code ?? "";
      if (answer.status >= 200 && answer.status < 300) {
        if (answer.body) {
          answered = job;
          return carrier.took(answer.body, job);
        }
        // What it did is unknown: nothing behind it is sent, and the page starts again.
        jobs.length = 0;
        return carrier.unreadable();
      }
      // The cart may be an order, unpaid or not, or gone: only reading it says which.
      const moved = code === "cart_completed" || (answer.status === 404 && job.kind === "add" && !!carrier.id());
      if ((moved || (answer.status === 409 && code === "version")) && reads++ < 3) {
        const now = await read();
        if (now.status === 404) carrier.forget();
        else if (now.status === 200 && now.body) {
          carrier.took(now.body, { kind: "read" });
          // A 404 with the cart still there was about the thing added.
          if (answer.status === 404 && carrier.id()) {
            answered = job;
            return carrier.refused(answer.body ?? { status: 404 }, job);
          }
        } else await pause();
        made = undefined;
        continue;
      }
      if (answer.status >= 400 && answer.status < 500 && !WAITS.includes(code)) {
        answered = job;
        return carrier.refused(answer.body ?? { status: answer.status }, job);
      }
      await pause();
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


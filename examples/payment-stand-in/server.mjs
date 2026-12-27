// A stand-in for Revolut's Merchant API and for Stripe's API, written from their documentation,
// for trying this server without an account. Orders are kept in memory and every name, key and number is invented.
//   node server.mjs [port]
// Control: POST /_/pay/<order id> {"outcome":"paid"|"declined"|"processing","reason":…,"method":"card"|…},
//          POST /_/dispute/<order id> {"state":…,"id":<to change one>},
//          POST /_/fault {"create":"lost"} or {"capture":"lost"|"refused"}, or {"list":"fails"} (the next one only), GET /_/state.
// Money to be captured later is held by "paid"; {"hold_s":60} ends the hold sooner than 7 days.
// Stripe's paths begin /v1/; `<order id>` above is then a `pi_` or `cs_` ID, and
// POST /_/refund/<re_ id> {"status":"failed"} makes a refund fail afterwards.
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";

const port = Number(process.argv[2] ?? 8282);
const orders = new Map();
const refundKeys = new Map();
const disputes = new Map();
const fault = {};
const log = [];

const problem = (code) => ({ code, message: "refused by the stand-in", timestamp: 0 });
const brief = ({ id, type, state, amount, currency }) => ({ id, type, state, amount, currency });

// Stripe: intents, sessions, refunds and disputes by ID.
const stripe = new Map();
const stripeKeys = new Map();
const now = () => Math.floor(Date.now() / 1000);
const made = (prefix, object, fields) => {
  const id = `${prefix}_${randomUUID().replaceAll("-", "")}`;
  const one = { id, object, created: now(), metadata: {}, ...fields };
  stripe.set(id, one);
  return one;
};
const stripeError = (code) => ({ error: { type: "invalid_request_error", code } });
const all = (object) => [...stripe.values()].filter((each) => each.object === object);

const WEEK = 7 * 24 * 3600;

function stripePay(one, body) {
  if (one.object === "checkout.session") {
    if (body.outcome !== "paid") return one;
    const intent = made("pi", "payment_intent", { amount: one.amount_total, currency: one.currency, capture_method: one.capture_method });
    stripePay(intent, body);
    const payment_status = intent.status === "succeeded" ? "paid" : "unpaid";
    return Object.assign(one, { status: "complete", payment_status, payment_intent: intent.id });
  }
  if (body.outcome !== "paid") {
    one.last_payment_error = { type: "card_error", code: "card_declined", decline_code: body.reason };
    return one;
  }
  const card = body.method ? { wallet: { type: body.method } } : {};
  const manual = one.capture_method === "manual";
  if (manual) card.capture_before = now() + (body.hold_s ?? WEEK);
  return Object.assign(one, {
    status: manual ? "requires_capture" : "succeeded",
    amount_received: manual ? 0 : one.amount,
    amount_capturable: manual ? one.amount : 0,
    last_payment_error: null,
    latest_charge: { payment_method_details: { type: "card", card } },
  });
}

function stripeMake(kind, body) {
  const metadata = {};
  for (const [name, value] of Object.entries(body)) {
    const found = /^metadata\[(\w+)\]$/.exec(name);
    if (found) metadata[found[1]] = value;
  }
  if (kind === "payment_intents") {
    const amount = Number(body.amount);
    if (!Number.isInteger(amount) || !body.currency) return [400, stripeError("parameter_invalid")];
    const one = made("pi", "payment_intent", { amount, amount_received: 0, currency: body.currency.toLowerCase() });
    return [200, Object.assign(one, { status: "requires_payment_method", capture_method: body.capture_method, client_secret: `${one.id}_secret`, metadata })];
  }
  if (kind === "checkout/sessions") {
    const amount = Number(body["line_items[0][price_data][unit_amount]"]);
    const one = made("cs", "checkout.session", { amount_total: amount, status: "open", payment_status: "unpaid" });
    return [200, Object.assign(one, {
      capture_method: body["payment_intent_data[capture_method]"] ?? "automatic",
      currency: body["line_items[0][price_data][currency]"].toLowerCase(),
      client_reference_id: body.client_reference_id,
      url: `http://127.0.0.1:${port}/checkout/${one.id}`,
    })];
  }
  const intent = stripe.get(body.payment_intent);
  if (!intent) return [404, stripeError("resource_missing")];
  const amount = Number(body.amount);
  let given = 0;
  for (const each of all("refund")) {
    if (each.payment_intent === intent.id && each.status !== "failed") given += each.amount;
  }
  if (!(amount <= intent.amount_received - given)) return [400, stripeError("amount_too_large")];
  return [200, made("re", "refund", { amount, currency: intent.currency, payment_intent: intent.id, status: "succeeded", metadata })];
}

// One capture; what it leaves is given back. A key answers again as it did the first time.
function stripeCapture(one, body, key) {
  const seen = stripeKeys.get(`capture ${key}`);
  if (seen) return seen.body === JSON.stringify(body) ? seen.reply : [400, { error: { type: "idempotency_error" } }];
  const amount = Number(body.amount_to_capture ?? one.amount_capturable);
  let reply;
  if (fault.capture === "refused") {
    delete fault.capture;
    reply = [402, { error: { type: "card_error", code: "capture_charge_authorization_expired" } }];
  } else if (one.status !== "requires_capture") reply = [400, stripeError("payment_intent_unexpected_state")];
  else if (!(amount > 0 && amount <= one.amount_capturable)) reply = [400, stripeError("amount_too_large")];
  else reply = [200, Object.assign(one, { status: "succeeded", amount_received: amount, amount_capturable: 0 })];
  if (key) stripeKeys.set(`capture ${key}`, { body: JSON.stringify(body), reply });
  if (reply[0] === 200 && fault.capture === "lost") {
    delete fault.capture;
    return [0];
  }
  return reply;
}

function stripeAnswer(method, url, headers, body) {
  if (headers.authorization !== "Bearer sk_test_standin") return [401, stripeError("api_key_invalid")];
  if (!headers["stripe-version"]) return [400, stripeError("version")];
  const path = url.pathname.split("/").filter(Boolean).slice(1);
  const kind = path[0] === "checkout" ? "checkout/sessions" : path[0];
  const [id, verb] = path.slice(path[0] === "checkout" ? 2 : 1);
  log.push(`${method} ${url.pathname}${url.search}${method === "POST" ? ` ${JSON.stringify(body)}` : ""}`);
  if (kind === "payment_method_domains") {
    return [200, method === "POST" ? { apple_pay: { status: "active" } } : { data: [{ apple_pay: { status: "active" } }] }];
  }
  const object = { payment_intents: "payment_intent", "checkout/sessions": "checkout.session", refunds: "refund", disputes: "dispute" }[kind];
  if (!object) return [404, stripeError("resource_missing")];
  if (id) {
    const one = stripe.get(id);
    if (one?.object !== object) return [404, stripeError("resource_missing")];
    if (!verb) return [200, one];
    if (verb === "cancel" && one.status !== "succeeded") return [200, Object.assign(one, { status: "canceled", amount_capturable: 0 })];
    if (verb === "capture") return stripeCapture(one, body, headers["idempotency-key"]);
    if (verb === "expire" && one.status === "open") return [200, Object.assign(one, { status: "expired" })];
    return [400, stripeError("unexpected_state")];
  }
  if (method === "GET") {
    if (fault.list) {
      delete fault.list;
      return [429, stripeError("rate_limit")];
    }
    const from = Number(url.searchParams.get("created[gte]") ?? 0);
    const to = Number(url.searchParams.get("created[lte]") ?? Infinity);
    const intent = url.searchParams.get("payment_intent");
    const data = all(object).filter((each) => each.created >= from && each.created <= to && (!intent || each.payment_intent === intent));
    return [200, { data, has_more: false }];
  }
  const key = headers["idempotency-key"];
  const seen = stripeKeys.get(`${kind} ${key}`);
  if (seen) {
    return seen.body === JSON.stringify(body) ? [200, stripe.get(seen.id)] : [400, { error: { type: "idempotency_error" } }];
  }
  const [status, reply] = stripeMake(kind, body);
  if (status === 200 && key) stripeKeys.set(`${kind} ${key}`, { id: reply.id, body: JSON.stringify(body) });
  if (status === 200 && fault.create === "lost" && kind !== "refunds") {
    delete fault.create;
    return [0];
  }
  return [status, reply];
}

function control(path, body) {
  if (path[1] === "fault") return [200, Object.assign(fault, body)];
  const theirs = stripe.get(path[2]);
  if (theirs) {
    if (path[1] === "pay" && ["succeeded", "requires_capture"].includes(theirs.status)) {
      return [400, { error: { type: "invalid_request_error", code: "payment_intent_unexpected_state", payment_intent: theirs } }];
    }
    if (path[1] === "pay") return [200, stripePay(theirs, body)];
    if (path[1] === "refund") return [200, Object.assign(theirs, body)];
    const known = body.id && stripe.get(body.id);
    const dispute = known || made("dp", "dispute", { payment_intent: theirs.payment_intent ?? theirs.id });
    return [200, Object.assign(dispute, { status: body.state ?? "needs_response" })];
  }
  const order = orders.get(path[2]);
  if (!order) return [404, problem("not_found")];
  if (path[1] === "dispute") {
    const id = body.id ?? randomUUID();
    const payment = { order_id: order.id, amount: order.amount, currency: order.currency };
    disputes.set(id, { id, state: body.state ?? "needs_response", amount: order.amount, currency: order.currency, payment });
    return [200, disputes.get(id)];
  }
  // Revolut is still working on it: no second payment, and no cancel, until the next word.
  if (body.outcome === "processing") {
    order.state = "processing";
    return [200, order];
  }
  const paid = body.outcome === "paid";
  if (!paid && order.state === "processing") order.state = "pending";
  const manual = order.capture_mode === "manual";
  order.payments.push({
    id: randomUUID(),
    amount: order.amount,
    payment_method: { type: body.method ?? "card" },
    state: paid ? (manual ? "authorised" : "captured") : "declined",
    ...(paid ? {} : { decline_reason: body.reason ?? "do_not_honour" }),
  });
  if (paid) order.state = manual ? "authorised" : "completed";
  if (paid && manual) order.capture_deadline = new Date(Date.now() + (body.hold_s ?? WEEK) * 1000).toISOString();
  return [200, order];
}

function create(body) {
  if (!Number.isInteger(body.amount) || !body.currency) return [400, problem("validation")];
  // Revolut answers 500 to these sent as `null` instead of left out.
  if (["metadata", "capture_mode", "redirect_url"].some((field) => body[field] === null)) return [500, problem("internal_server_error")];
  const id = randomUUID();
  orders.set(id, {
    ...body,
    id,
    token: `tok_${id}`,
    made: Date.now(),
    type: "payment",
    state: "pending",
    capture_mode: body.capture_mode ?? "automatic",
    payments: [],
    checkout_url: `http://127.0.0.1:${port}/checkout/${id}`,
  });
  if (fault.create === "lost") {
    delete fault.create;
    return [0];
  }
  return [201, orders.get(id)];
}

// Past `expire_pending_after` an order stays `pending` and can be cancelled, but can no longer be paid.
function lapse(order) {
  const seconds = Number(/^PT(\d+)S$/.exec(order.expire_pending_after ?? "")?.[1]);
  if (order.state !== "pending" || !seconds || Date.now() < order.made + seconds * 1000) return;
  delete order.token;
  delete order.checkout_url;
}

function change(order, what, body, key) {
  if (what === "cancel") {
    // Cancelling a cancelled order answers it as it is.
    if (order.state === "cancelled") return [200, order];
    if (order.state !== "pending" && order.state !== "authorised") return [409, problem("conflict")];
    order.state = "cancelled";
    return [200, order];
  }
  if (what === "capture") {
    // The same sum again answers the order as it is; another is refused.
    if (order.captured !== undefined) return order.captured === body.amount ? [200, order] : [422, problem("validation")];
    if (fault.capture === "refused") {
      delete fault.capture;
      return [422, problem("validation")];
    }
    if (order.state !== "authorised" || !(body.amount > 0 && body.amount <= order.amount)) return [422, problem("validation")];
    Object.assign(order, { state: "completed", captured: body.amount });
    delete order.capture_deadline;
    if (fault.capture === "lost") {
      delete fault.capture;
      return [0];
    }
    return [200, order];
  }
  if (what !== "refund") return [404, problem("not_found")];
  if (refundKeys.has(key)) return [201, orders.get(refundKeys.get(key))];
  let given = 0;
  for (const each of orders.values()) if (each.related_order_id === order.id) given += each.amount;
  if (order.state !== "completed" || !(body.amount <= (order.captured ?? order.amount) - given)) return [422, problem("validation")];
  const id = randomUUID();
  orders.set(id, { ...body, id, type: "refund", state: "completed", payments: [], related_order_id: order.id });
  if (key) refundKeys.set(key, id);
  return [201, orders.get(id)];
}

function answer(method, url, headers, body) {
  const path = url.pathname.split("/").filter(Boolean);
  if (path[0] === "_") return method === "GET" ? [200, { orders: [...orders.values()], stripe: [...stripe.values()], log }] : control(path, body);
  if (path[0] === "v1") return stripeAnswer(method, url, headers, body);
  if (headers.authorization !== "Bearer sk_standin") return [401, problem("unauthenticated")];
  if (!headers["revolut-api-version"]) return [400, problem("bad_request")];
  log.push(`${method} ${url.pathname}${url.search}${method === "POST" ? ` ${JSON.stringify(body)}` : ""}`);
  if (url.pathname === "/api/apple-pay/domains/register" && method === "POST") {
    return body.domain ? [204] : [400, problem("validation")];
  }
  if (path[0] === "api" && path[1] === "disputes" && method === "GET") {
    const found = disputes.get(path[2]);
    return found ? [200, found] : [404, problem("not_found")];
  }
  if (path[0] !== "api" || path[1] !== "orders") return [404, problem("not_found")];
  if (path.length === 2) {
    if (method === "POST") return create(body);
    if (fault.list) {
      delete fault.list;
      return [429, problem("too_many_requests")];
    }
    const wanted = url.searchParams.get("merchant_order_data_reference");
    const found = [...orders.values()].filter((each) => !wanted || each.merchant_order_data?.reference === wanted);
    return [200, { orders: found.map(brief) }];
  }
  const order = orders.get(path[2]);
  if (!order) return [404, problem("not_found")];
  lapse(order);
  if (method === "GET" && path.length === 3) return [200, order];
  return change(order, path[3], body, headers["idempotency-key"]);
}

createServer(async (req, res) => {
  let text = "";
  for await (const chunk of req) text += chunk;
  let status, reply;
  try {
    const form = req.headers["content-type"] === "application/x-www-form-urlencoded";
    const body = form ? Object.fromEntries(new URLSearchParams(text)) : JSON.parse(text || "{}");
    [status, reply] = answer(req.method, new URL(req.url, "http://stand.in"), req.headers, body);
  } catch {
    [status, reply] = [400, problem("bad_request")];
  }
  // A create or capture whose reply is lost: it is done and the connection is dropped.
  if (status === 0) return req.socket.destroy();
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(status === 204 ? undefined : JSON.stringify(reply));
}).listen(port, "127.0.0.1", () => console.log(`Payment stand-in on http://127.0.0.1:${port}`));

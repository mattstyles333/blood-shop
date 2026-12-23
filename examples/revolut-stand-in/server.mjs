// A stand-in for Revolut's Merchant API, written from its documentation, for trying this server
// without an account. Orders are kept in memory and every name, key and number is invented.
//   node server.mjs [port]
// Control: POST /_/pay/<order id> {"outcome":"paid"|"declined","reason":…,"method":"card"|…},
//          POST /_/dispute/<order id> {"state":…,"id":<to change one>},
//          POST /_/fault {"create":"lost"}, GET /_/state.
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

function control(path, body) {
  if (path[1] === "fault") return [200, Object.assign(fault, body)];
  const order = orders.get(path[2]);
  if (!order) return [404, problem("not_found")];
  if (path[1] === "dispute") {
    const id = body.id ?? randomUUID();
    const payment = { order_id: order.id, amount: order.amount, currency: order.currency };
    disputes.set(id, { id, state: body.state ?? "needs_response", amount: order.amount, currency: order.currency, payment });
    return [200, disputes.get(id)];
  }
  const paid = body.outcome === "paid";
  order.payments.push({
    id: randomUUID(),
    amount: order.amount,
    payment_method: { type: body.method ?? "card" },
    state: paid ? "captured" : "declined",
    ...(paid ? {} : { decline_reason: body.reason ?? "do_not_honour" }),
  });
  if (paid) order.state = "completed";
  return [200, order];
}

function create(body) {
  if (!Number.isInteger(body.amount) || !body.currency) return [400, problem("validation")];
  const id = randomUUID();
  orders.set(id, {
    ...body,
    id,
    token: `tok_${id}`,
    type: "payment",
    state: "pending",
    payments: [],
    checkout_url: `http://127.0.0.1:${port}/checkout/${id}`,
  });
  if (fault.create === "lost") {
    delete fault.create;
    return [0];
  }
  return [201, orders.get(id)];
}

function change(order, what, body, key) {
  if (what === "cancel") {
    if (order.state !== "pending" && order.state !== "authorised") return [409, problem("conflict")];
    order.state = "cancelled";
    return [200, order];
  }
  if (what !== "refund") return [404, problem("not_found")];
  if (refundKeys.has(key)) return [201, orders.get(refundKeys.get(key))];
  let given = 0;
  for (const each of orders.values()) if (each.related_order_id === order.id) given += each.amount;
  if (order.state !== "completed" || !(body.amount <= order.amount - given)) return [422, problem("validation")];
  const id = randomUUID();
  orders.set(id, { ...body, id, type: "refund", state: "completed", payments: [], related_order_id: order.id });
  if (key) refundKeys.set(key, id);
  return [201, orders.get(id)];
}

function answer(method, url, headers, body) {
  const path = url.pathname.split("/").filter(Boolean);
  if (path[0] === "_") return method === "GET" ? [200, { orders: [...orders.values()], log }] : control(path, body);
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
    const wanted = url.searchParams.get("merchant_order_data_reference");
    const found = [...orders.values()].filter((each) => !wanted || each.merchant_order_data?.reference === wanted);
    return [200, { orders: found.map(brief) }];
  }
  const order = orders.get(path[2]);
  if (!order) return [404, problem("not_found")];
  if (method === "GET" && path.length === 3) return [200, order];
  return change(order, path[3], body, headers["idempotency-key"]);
}

createServer(async (req, res) => {
  let text = "";
  for await (const chunk of req) text += chunk;
  let status, reply;
  try {
    [status, reply] = answer(req.method, new URL(req.url, "http://stand.in"), req.headers, JSON.parse(text || "{}"));
  } catch {
    [status, reply] = [400, problem("bad_request")];
  }
  // A create whose reply is lost: the order is made and the connection is dropped.
  if (status === 0) return req.socket.destroy();
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(status === 204 ? undefined : JSON.stringify(reply));
}).listen(port, "127.0.0.1", () => console.log(`Revolut stand-in on http://127.0.0.1:${port}`));

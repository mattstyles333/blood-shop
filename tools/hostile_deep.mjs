// The second round of tools/hostile.mjs (`--deep`): values that pass the door and may break a shop
// later. One at a time, each goes into one field of a write that works; then every public page and
// every admin list is read, and none may answer 500.

const FAR = "9223372036854775807";
const LONG = Array.from({ length: 3000 }, (_, i) => "abcdefghjkmnpqrstvwxyz"[(i * 7 + (i >> 4)) % 22]).join("");
const NUMBERS = [FAR, "-9223372036854775808", "2147483648", "-1", "0", "1e400", "1.5", "18446744073709551616"];
const STRINGS = [
  "", "   ", "\u202e\u2066x\u200f", LONG, "infinity", "-infinity", "now", "epoch", "yesterday", "2026-01-01",
  "0000-00-00T00:00:00Z", "1899-12-31T23:59:59Z", "9999-12-31T23:59:59-14:00", "294276-01-01T00:00:00Z",
  "2026-06-30T23:59:60Z", "Europe/Nowhere", "europe/london", "EST5EDT", "localtime", "posixrules", "Factory",
  "zz-ZZ", "en-", "en_GB", "1e400", "NaN", "XXX", "JPY", "KWD", "CLF", "%_\\", "(a+)+$", "a,b|c", "0", FAR,
].map((v) => JSON.stringify(v));
const DEEP = "[".repeat(200) + "]".repeat(200);
const SHAPES = ["null", "{}", "[]", "true", DEEP, "1e400", '{"a":1,"a":2}', '{"$ref":"x","a":{"b":1e400}}'];

const price = { currency: "GBP", min_quantity: 1, amount: 12000, compare_at: 15000, on_request: false };

// Each write in the order that lets the next one stand. `key` is who sends it.
const WRITES = [
  ["PUT", "/v1/admin/settings", { name: "Shop", timezone: "Europe/London", contact: { email: "a@example.com", phone: "1", hours: "9", address: "x" }, policies: [{ code: "returns", title: "Returns", url: "/pages/returns" }], checkout: { enabled: true }, private_retention_days: 730, private_on_delete: "keep", dispatch: { cutoff: "14:00", days: [1, 2, 3], delivery_days: [1, 2], closed: ["2027-01-01"] }, uploads: { files_per_cart_hour: 10, mb_per_cart: 10 }, brand: { accent: "#000000", radius_px: 4, weight_head: 600, logo: { url: "https://example.com/a.png", alt: "a", width: 10, height: 10 } } }],
  ["PUT", "/v1/admin/markets/uk", { name: "UK", currency: "GBP", locale: "en-GB", countries: ["GB"], tax_inclusive: true, is_default: true, currencies: [{ currency: "EUR", rate: "1.17", round_to: 50, ending: 0, status: "active" }] }],
  ["PUT", "/v1/admin/storefronts/main", { name: "Main", status: "active", urls: ["https://shop.example.com"], locales: ["en-GB", "fr"], markets: ["uk"], default_market: "uk", sign_up: "open" }],
  ["PUT", "/v1/admin/attributes/lens_width", { label: "Lens width", type: "number", unit: "mm", is_facet: true, position: 1 }],
  ["PUT", "/v1/admin/configurators/lenses", { name: "Lenses", doc: { steps: [{ id: "use", label: "Use", kind: "choice", options: [{ id: "far", label: "Far", price: { GBP: 500 } }] }] } }],
  ["PUT", "/v1/admin/products/aviator", { title: "Aviator", subtitle: "s", description: "d", brand: "Acme", kind: "goods", status: "active", tax_class: "standard", attributes: { lens_width: 52 }, content: { care: "x" }, seo: { title: "t" }, configurator: "lenses", lead_min_days: 1, lead_max_days: 3, rank: 1, storefronts: ["main"], options: [{ code: "colour", label: "Colour", position: 0, values: [{ code: "black", label: "Black", swatch: "#000", position: 0 }] }], variants: [{ sku: "FRAME-1", gtin: "5012345678900", title: "Black", options: { colour: "black" }, weight_g: 30, stock_policy: "tracked", status: "active", position: 0 }], media: [{ url: "https://example.com/a.png", alt: "a", kind: "image", width: 10, height: 10, position: 0 }] }],
  ["PUT", "/v1/admin/collections/sunglasses", { title: "Sunglasses", description: "d", content: { care: "x" }, seo: { title: "t" }, position: 1, status: "active", products: ["aviator"], storefronts: ["main"] }],
  ["PUT", "/v1/admin/collections/by-rule", { title: "Rule", status: "active", rule: { all: [{ attribute: "lens_width", gte: 1, lte: 99 }] } }],
  ["PUT", "/v1/admin/price_lists/base", { name: "Base", market: "uk", priority: 0, audience: "everyone", companies: [], starts_at: "2026-01-01T00:00:00Z", ends_at: "2099-01-01T00:00:00Z", status: "active", prices: [{ sku: "FRAME-1", ...price }], configurator_prices: [{ configurator: "lenses", key: "use.far", currency: "GBP", amount: 500, on_request: false }] }],
  ["PUT", "/v1/admin/locations/main", { name: "Main", position: 0, status: "active" }],
  ["POST", "/v1/admin/stock", { sku: "FRAME-1", location: "main", on_hand: 50, reason: "count" }],
  ["PUT", "/v1/admin/shipping_zones/home", { countries: ["GB"], postcode_include: ["IV"], postcode_exclude: ["JE"], position: 0, duties_unpaid: false, rates: [{ code: "std", name: "Standard", amount: 500, currency: "GBP", free_from: 10000, min_weight_g: 0, max_weight_g: 1000, min_days: 1, max_days: 3, position: 0 }] }],
  ["PUT", "/v1/admin/tax_rates", { country: "GB", tax_class: "standard", rate_ppm: 200000, name: "VAT" }],
  ["PUT", "/v1/admin/discounts/ten", { automatic: false, storefront: "main", title: "10%", kind: "percent", value: 1000, currency: "GBP", min_subtotal: 0, min_quantity: 1, starts_at: "2026-01-01T00:00:00Z", ends_at: "2099-01-01T00:00:00Z", usage_limit: 100, per_customer_limit: 1, combines: false, status: "active", codes: ["SAVE10"] }],
  ["POST", "/v1/admin/discounts/ten/codes", { count: 1, prefix: "S-", usage_limit: 1 }],
  ["PUT", "/v1/admin/pages/delivery", { kind: "page", title: "Delivery", summary: "s", body_markdown: "b", sections: [], seo: { title: "t" }, status: "published", published_at: "2026-01-05T09:00:00Z" }],
  ["PUT", "/v1/admin/menus/main", { items: [{ label: "Delivery", url: "/pages/delivery" }] }],
  ["PUT", "/v1/admin/redirects", { from_path: "/help", to_path: "/pages/delivery", code: 301 }],
  ["PUT", "/v1/admin/webhooks/whk_hostile01", { url: "https://example.com/hook", types: ["market.updated"] }],
  ["PUT", "/v1/admin/translations/product/aviator/fr", { fields: { title: "Aviateur" } }],
  ["PUT", "/v1/admin/translations/page/delivery/fr", { fields: { title: "Livraison" } }],
  ["POST", "/v1/admin/companies", { name: "Reed", vat_number: "GB123456789", registration_number: "1", website: "https://example.com" }],
];

const PUBLIC = [
  "/v1/store", "/v1/products", "/v1/products?currency=EUR", "/v1/products?locale=fr", "/v1/products?sort=price_asc",
  "/v1/products?sort=price_desc", "/v1/products?sort=newest", "/v1/products?sort=title", "/v1/products?q=aviator", "/v1/products?q=%25_%5C",
  "/v1/products?collection=sunglasses", "/v1/products/aviator", "/v1/products/aviator?currency=EUR&locale=fr",
  "/v1/collections", "/v1/collections/sunglasses", "/v1/collections/by-rule", "/v1/products/aviator/configurator",
  "/v1/discounts/SAVE10", "/v1/pages", "/v1/pages/delivery", "/v1/pages/delivery?locale=fr", "/v1/menus/main",
  "/v1/redirects?path=/help", "/v1/products/aviator/reviews",
];
const ADMIN = ["settings", "storefronts", "markets", "attributes", "products", "collections", "price_lists", "price_problems",
  "locations", "stock", "movements", "shipping_zones", "tax_rates", "discounts", "discounts/ten/codes", "pages", "menus",
  "redirects", "reviews", "webhooks", "companies", "customers", "events", "configurators", "translations"].map((p) => `/v1/admin/${p}`);

const address = { first_name: "A", last_name: "B", company: "C", line1: "1 Road", line2: "x", city: "London", postcode: "SW1A 1AA", country: "GB", phone: "1" };
const line = { sku: "FRAME-1", quantity: 1, answers: { use: "far" }, reference: "r" };

// The shopper's writes, against a cart made by the first of them: `:cart` and `:line` are its ids.
const CART_WRITES = [
  ["POST", "/v1/carts", { market: "uk", currency: "GBP", locale: "en-GB", lines: [line], link_code: "SAVE10" }],
  ["POST", "/v1/carts/:cart/lines", { lines: [line] }],
  ["PATCH", "/v1/carts/:cart/lines/:line", { quantity: 2, answers: { use: "far" }, reference: "r" }],
  ["PATCH", "/v1/carts/:cart", { market: "uk", currency: "EUR", locale: "fr", email: "a@example.com", phone: "1", first_name: "A", last_name: "B", shipping_address: address, billing_address: address, shipping_option: "std", po_number: "1", note: "n", marketing_consent: true, use_credit: false, discount_codes: ["SAVE10"] }],
];

/** Every place in a body: each leaf and each object or list. */
function* places(value, path = []) {
  if (path.length) yield [path, value];
  if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) yield* places(v, [...path, Array.isArray(value) ? Number(k) : k]);
  }
}

function withText(body, path, text) {
  const copy = structuredClone(body);
  let at = copy;
  for (const k of path.slice(0, -1)) at = at[k];
  at[path.at(-1)] = "\u0001HERE";
  return JSON.stringify(copy).replace('"\\u0001HERE"', () => text);
}

export async function deep(base, { PK, SK }, only) {
  const failures = new Map();
  let writes = 0;
  let accepted = 0;
  let cart = null;
  const ask = async (method, path, key, body, token) => {
    try {
      const res = await fetch(new URL(path, base), { method, body, signal: AbortSignal.timeout(20000), headers: { Authorization: `Bearer ${key}`, ...(token ? { "Cart-Token": token } : {}), ...(body ? { "Content-Type": "application/json" } : {}) } });
      return { status: res.status, text: await res.text() };
    } catch (error) {
      return { status: 0, text: String(error.cause ?? error) };
    }
  };
  const fail = (what, res) => {
    // One line for each kind of failure: the first value that caused it.
    const kind = what.replace(/ = .*?( ->|$)/s, "$1");
    if (!failures.has(kind)) failures.set(kind, `${what}: ${res.status} ${res.text.slice(0, 120)}`);
  };
  /** Reads everything; follows each list's cursor once, one row to a page. */
  const readAll = async (after) => {
    for (const [paths, key] of [[PUBLIC, PK], [ADMIN, SK]]) {
      await Promise.all(paths.map(async (path) => {
        let target = path;
        if (/\/(products|collections|pages|reviews)$/.test(path) || key === SK) target += `${path.includes("?") ? "&" : "?"}limit=1`;
        if (/\/(settings|price_lists\/|tax_rates)/.test(path)) target = path;
        const res = await ask("GET", target, key);
        if (res.status === 0 || res.status >= 500) return fail(`${after} -> GET ${path}`, res);
        const cursor = res.status === 200 && JSON.parse(res.text).page?.next_cursor;
        if (cursor) {
          const next = await ask("GET", `${target}${target.includes("?") ? "&" : "?"}cursor=${encodeURIComponent(cursor)}`, key);
          if (next.status === 0 || next.status >= 500) fail(`${after} -> GET ${path} second page`, next);
        }
        if (path === "/v1/admin/price_problems" && res.status === 200 && JSON.parse(res.text).data.length) fail(`${after} -> prices cannot be worked out`, res);
      }));
    }
    await readCart(after);
    const configure = await ask("POST", "/v1/products/aviator/configure", PK, JSON.stringify({ market: "uk", variant: "FRAME-1", quantity: 1, answers: { use: "far" } }));
    if (configure.status === 0 || configure.status >= 500) fail(`${after} -> configure`, configure);
  };
  const makeCart = async () => {
    const res = await ask("POST", "/v1/carts", PK, JSON.stringify({ market: "uk", lines: [line] }));
    if (res.status >= 300) return console.log(`no cart: ${res.status} ${res.text.slice(0, 250)}`);
    const made = JSON.parse(res.text);
    cart = { id: made.cart.id, token: made.token, line: made.cart.lines[0].id };
  };
  const readCart = async (after) => {
    if (!cart) return;
    for (const path of [`/v1/carts/${cart.id}`, `/v1/carts/${cart.id}?include=pricing`, "/v1/countries?locale=fr"]) {
      const res = await ask("GET", path, PK, undefined, cart.token);
      if (res.status === 0 || res.status >= 500) fail(`${after} -> GET ${path.replace(cart.id, ":cart")}`, res);
    }
  };
  const send = async (method, path, key, body, what, token) => {
    writes++;
    const res = await ask(method, path, key, body, token);
    if (res.status === 0 || res.status >= 500) fail(what, res);
    return res;
  };

  for (const [method, path, body, who] of WRITES) {
    const res = await send(method, path, who ? PK : SK, JSON.stringify(body), `${method} ${path} as seeded`);
    if (res.status >= 300) console.log(`seed refused: ${method} ${path} ${res.status} ${res.text.slice(0, 250)}`);
  }
  await makeCart();
  await readAll("seeded");

  for (const [method, path, body, who] of WRITES) {
    if (only && !path.includes(only)) continue;
    const key = who ? PK : SK;
    const restore = () => ask(method, path, key, JSON.stringify(body));
    for (const [at, value] of places(body)) {
      const texts = typeof value === "number" ? [...NUMBERS, ...SHAPES.slice(0, 2)]
        : typeof value === "string" ? [...STRINGS, "null"]
        : SHAPES;
      for (const text of texts) {
        const what = `${method} ${path} ${at.join(".")} = ${text.slice(0, 40)}`;
        const res = await send(method, path, key, withText(body, at, text), what);
        if (res.status < 300) {
          accepted++;
          await readAll(what);
          await restore();
        }
      }
    }
    // The same name twice, and the key in the path.
    const twice = JSON.stringify(body).replace(/^\{"([^"]+)":/, (all, name) => `{"${name}":null,${all.slice(1)}`);
    if ((await send(method, path, key, twice, `${method} ${path} name twice`)).status < 300) await readAll(`${method} ${path} name twice`);
    const last = path.split("/").at(-1);
    if (method === "PUT" && !["settings", "tax_rates", "redirects", "fr", "main", "uk"].includes(last)) {
      for (const name of [" ", "%E2%80%AEx", LONG, "infinity", "%25_", ".."]) {
        const other = path.slice(0, -last.length) + name;
        const what = `${method} ${path} key = ${name.slice(0, 40)}`;
        const res = await send(method, other, key, JSON.stringify(body), what);
        if (res.status < 300) {
          accepted++;
          await readAll(what);
          await ask("DELETE", other, key);
        }
      }
    }
    await restore();
    console.log(`${path}: ${writes} writes, ${accepted} accepted, ${failures.size} kinds of failure`);
  }
  for (const [method, path, body] of CART_WRITES) {
    if (only && !path.includes(only)) continue;
    await makeCart();
    if (!cart) break;
    const target = () => path.replace(":cart", cart.id).replace(":line", cart.line);
    for (const [at, value] of places(body)) {
      const texts = typeof value === "number" ? [...NUMBERS, ...SHAPES.slice(0, 2)]
        : typeof value === "string" ? [...STRINGS, "null"]
        : SHAPES;
      for (const text of texts) {
        const what = `${method} ${path} ${at.join(".")} = ${text.slice(0, 40)}`;
        const res = await send(method, target(), PK, withText(body, at, text), what, cart.token);
        if (res.status < 300) {
          accepted++;
          await readCart(what);
          // What was accepted stays on the cart, so the next value goes onto a new one.
          await makeCart();
        }
      }
    }
    const twice = JSON.stringify(body).replace(/^\{"([^"]+)":/, (all, name) => `{"${name}":null,${all.slice(1)}`);
    await send(method, target(), PK, twice, `${method} ${path} name twice`, cart.token);
    await readCart(`${method} ${path} name twice`);
    console.log(`${path}: ${writes} writes, ${accepted} accepted, ${failures.size} kinds of failure`);
  }
  console.log(`deep: ${writes} writes, ${accepted} accepted, ${failures.size} failures`);
  for (const failure of [...failures.values()].slice(0, 80)) console.log(failure);
  return failures.size;
}

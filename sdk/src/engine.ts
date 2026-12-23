/**
 * Prices in the browser: the server's own engine as WebAssembly, so a shopper sees the new price
 * in the same frame. When it cannot be used (blocked file, wrong hash, a policy without
 * `'wasm-unsafe-eval'`, a browser without SIMD, a trap, no memory) the same calls answer from the
 * server. A number worked out here is a preview and never goes into an order.
 *
 * There are two files, each loaded on its own and only when first asked for: `cart` (totals and
 * `money`) and `configure` (a product's options and their prices). One failing leaves the other.
 *
 * ```ts
 * import { createShop, webStorage } from "@bloodshop/sdk";
 * import { createEngine } from "@bloodshop/sdk/engine";
 * // One token store for both, so a call to the server is made as the same shopper.
 * const storage = webStorage(localStorage);
 * const shop = createShop({ url, key, storage });
 * const engine = createEngine({ url, key, storage, engine: store.engine });
 * const cart = await shop.carts.get(id, { include: "pricing" });
 * const preview = await engine.totals(cart);
 * // When the page is idle, so the first change in the cart is already priced here:
 * requestIdleCallback(() => void engine.ready("cart"));
 * ```
 *
 * Exported apart from the main entry: a storefront that does not import it does not ship it.
 */
import type { ShopOptions } from "./options.ts";
import { call } from "./request.ts";
import type { TokenStorage } from "./tokens.ts";

/** One of `store.get.engine`'s files. */
export interface EngineFile {
  url: string;
  /** SHA-256 of the file, hex. */
  hash: string;
}

/** `store.get.engine`. */
export interface EngineFiles {
  cart: EngineFile;
  configure: EngineFile;
}

export type EnginePart = keyof EngineFiles;

/** What the engine configures from, and what to ask the server for when it cannot. */
export interface ConfigureInput {
  /** The product's handle. */
  handle: string;
  market: string;
  variant?: string;
  quantity: number;
  answers: Record<string, unknown>;
  /** The configurator document and the product's limits, as the server's own JSON text. */
  doc: string;
  limits?: string;
  currency: string;
  /** The shopper's language, for the engine's messages. */
  locale?: string;
  /** The variant's price in minor units; null when it has none. */
  base: number | "on_request" | "hidden" | null;
  attributes: Record<string, string[]>;
  files: Record<string, string>;
  prices: Record<string, number | "on_request" | "hidden">;
}

/** The parts of a cart the preview reads: `GET /v1/carts/{id}?include=pricing`. */
export interface PricedCart {
  id: string;
  currency: string;
  prices_hidden: boolean;
  pricing?: unknown;
  lines: { id: string; total?: { amount: number } | null }[];
  totals: Record<"subtotal" | "discount" | "shipping" | "tax" | "total", { amount: number } | null>;
  total_is_partial: boolean;
}

/**
 * Amounts in minor units, the same shape whoever worked them out. Null is not known: prices are
 * hidden from this shopper, or (`shipping`) delivery is on request. It never means free.
 */
export interface Preview {
  from: "browser" | "server";
  subtotal: number | null;
  discount: number | null;
  shipping: number | null;
  tax: number | null;
  total: number | null;
  total_is_partial: boolean;
  lines: { id: string; total: number | null }[];
}

export interface EngineOptions extends ShopOptions {
  /** The shop client's own, so the server is asked with the shopper's tokens. */
  storage: TokenStorage;
  /** Absent when the server carries no engine. */
  engine?: EngineFiles | null | undefined;
  /** How long to wait for a file before asking the server instead. */
  timeoutMs?: number;
}

export interface Engine {
  /** Starts loading that file; resolves to whether the browser can answer from it. */
  ready(part: EnginePart): Promise<boolean>;
  /** An `engine.Configuration`, as `products.configure` answers it. */
  configure(input: ConfigureInput): Promise<unknown>;
  totals(cart: PricedCart): Promise<Preview>;
  /** An amount of `Preview` written for a shopper, as `Money.display` is. */
  money(amount: number, currency: string, locale: string): Promise<string>;
}

/** Room for one input and one answer. A larger one goes to the server. */
const ROOM = 1 << 20;

/** A file that did not load is asked for again after these waits, then no more. */
const RETRY_AFTER_MS = [5_000, 30_000];

interface Exports {
  memory: WebAssembly.Memory;
  __wasm_call_ctors(): void;
  blood_alloc(length: number, align: number): number;
}
interface CartExports extends Exports {
  bs_totals(input: number, length: number, out: number, room: number): number;
  bs_money(input: number, length: number, out: number, room: number): number;
}
interface ConfigureExports extends Exports {
  bs_configure(input: number, length: number, doc: number, limits: number, out: number, room: number): number;
}

interface Machine<E extends Exports> {
  exports: E;
  input: number;
  output: number;
}

/** One file: loaded when first asked for, and by itself. */
function module<E extends Exports>(options: EngineOptions, part: EnginePart) {
  let loading: Promise<Machine<E> | null> | undefined;
  // A trap can leave the instance's memory half written: it is never used again.
  let broken = false;

  async function load(): Promise<Machine<E> | null> {
    const file = options.engine?.[part];
    if (!file) return null;
    try {
      const digest = btoa(String.fromCharCode(...(file.hash.match(/../g) ?? []).map((h) => Number.parseInt(h, 16))));
      const response = await (options.fetch ?? fetch)(new URL(file.url, options.url).toString(), {
        integrity: `sha256-${digest}`,
        signal: AbortSignal.timeout(options.timeoutMs ?? 10_000),
      });
      if (!response.ok) return null;
      const { instance } = await WebAssembly.instantiate(await response.arrayBuffer(), {});
      const exports = instance.exports as unknown as E;
      exports.__wasm_call_ctors();
      // Taken once and kept: nothing here is ever freed, so nothing can be freed twice or leak.
      const input = exports.blood_alloc(ROOM, 8) >>> 0;
      const output = exports.blood_alloc(ROOM, 8) >>> 0;
      return input && output ? { exports, input, output } : null;
    } catch {
      return null;
    }
  }

  let failures = 0;
  let notBefore = 0;

  function machine(): Promise<Machine<E> | null> {
    if (loading) return loading;
    if (failures > RETRY_AFTER_MS.length || Date.now() < notBefore) return Promise.resolve(null);
    loading = load().then((m) => {
      if (m) failures = 0;
      else {
        notBefore = Date.now() + (RETRY_AFTER_MS[failures++] ?? 0);
        loading = undefined;
      }
      return m;
    });
    return loading;
  }

  return {
    ready: async () => (await machine()) !== null && !broken,

    /** Writes the parts one after another, runs, and reads the answer; null asks the server. */
    async run(parts: string[], go: (m: Machine<E>, lengths: number[]) => number): Promise<unknown> {
      // After a failure nobody waits for the next try: it runs while the server answers.
      const retrying = failures > 0;
      const next = machine();
      const m = retrying ? null : await next;
      if (!m || broken) return null;
      try {
        const into = new Uint8Array(m.exports.memory.buffer, m.input, ROOM);
        const lengths: number[] = [];
        let at = 0;
        for (const text of parts) {
          const { read, written } = new TextEncoder().encodeInto(text, into.subarray(at));
          if (read < text.length) return null;
          lengths.push(written);
          at += written;
        }
        const length = go(m, lengths);
        if (length < 0) return null;
        // The memory may have grown, so its buffer is read again.
        const bytes = new Uint8Array(m.exports.memory.buffer, m.output, length);
        const answer = JSON.parse(new TextDecoder().decode(bytes)) as { error?: unknown };
        return answer.error ? null : answer;
      } catch {
        broken = true;
        return null;
      }
    },
  };
}

export function createEngine(options: EngineOptions): Engine {
  const { storage } = options;
  const carts = module<CartExports>(options, "cart");
  const configurators = module<ConfigureExports>(options, "configure");

  const total = (lengths: number[]) => lengths.reduce((a, b) => a + b, 0);

  return {
    ready: (part) => (part === "cart" ? carts : configurators).ready(),

    async configure(input) {
      const { handle, market, variant, quantity, answers, doc, limits, currency, base, attributes, files, prices, locale } = input;
      const request = JSON.stringify({ currency, quantity, base, attributes, files, prices, answers, locale });
      const local = await configurators.run([doc, limits ?? "", request], (m, lengths) =>
        m.exports.bs_configure(m.input, total(lengths), lengths[0] ?? 0, lengths[1] ?? 0, m.output, ROOM),
      );
      if (local) return local;
      const operation = { method: "POST", path: "/v1/products/{handle}/configure", body: "json" as const, tokens: ["customer" as const] };
      // The server's messages in the same language as the engine's.
      const asked = locale ? { query: { locale } } : {};
      return call(options, storage, "products", operation, [handle, { market, variant, quantity, answers }, asked]);
    },

    async money(amount, currency, locale) {
      const local = (await carts.run([JSON.stringify({ amount, currency, locale })], (m, lengths) =>
        m.exports.bs_money(m.input, total(lengths), m.output, ROOM),
      )) as { display: string } | null;
      if (local) return local.display;
      // The server has no call for this; the browser's own formatting reads much the same.
      const format = new Intl.NumberFormat(locale, { style: "currency", currency });
      return format.format(amount / 10 ** (format.resolvedOptions().maximumFractionDigits ?? 2));
    },

    async totals(cart) {
      if (cart.pricing) {
        const { currency, prices_hidden, pricing } = cart;
        const local = (await carts.run([JSON.stringify({ currency, prices_hidden, pricing })], (m, lengths) =>
          m.exports.bs_totals(m.input, total(lengths), m.output, ROOM),
        )) as (Omit<Preview, "from"> & { shipping_on_request: boolean; selected_rate: string | null }) | null;
        if (local) {
          const { subtotal, discount, shipping, tax, total: sum, total_is_partial, lines } = local;
          // The engine sums what it knows, so hidden and unknown amounts come out as 0.
          const shown = (n: number | null) => (prices_hidden ? null : n);
          return {
            from: "browser",
            subtotal: shown(subtotal),
            discount: shown(discount),
            shipping: local.shipping_on_request || local.selected_rate === null ? null : shown(shipping),
            tax: shown(tax),
            total: shown(sum),
            total_is_partial,
            lines: lines.map((l) => ({ id: l.id, total: shown(l.total) })),
          };
        }
      }
      const operation = { method: "GET", path: "/v1/carts/{id}", tokens: ["cart" as const, "customer" as const] };
      const now = (await call(options, storage, "carts", operation, [cart.id])) as PricedCart;
      const amount = (m: { amount: number } | null | undefined) => m?.amount ?? null;
      return {
        from: "server",
        subtotal: amount(now.totals.subtotal),
        discount: amount(now.totals.discount),
        shipping: amount(now.totals.shipping),
        tax: amount(now.totals.tax),
        total: amount(now.totals.total),
        total_is_partial: now.total_is_partial,
        lines: now.lines.map((l) => ({ id: l.id, total: amount(l.total) })),
      };
    },
  };
}

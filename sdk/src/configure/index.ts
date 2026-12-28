/**
 * `<shop-configurator product="handle" variant="SKU">`: every step of a product with choices
 * (contract section 20). It is an app written in Blood (`packages/configure`), run as
 * WebAssembly by the one browser host (`docs/web.md`). This file only says where it is.
 *
 * `signin` is where "Sign in to see prices and order" leads; `shop:signin` is fired on the press.
 * `line="line_…"` changes a basket line. `order="ord_…" need="<step>"` answers what an order
 * still waits for. `layout="form"` is the compact form of someone who enters many jobs.
 * `href` is where a press leads in a browser that cannot run WebAssembly.
 */
import { forget, saved } from "../cart/net.ts";
import { each } from "../cart/host.js";

/** Said when the app itself could not be had; all else is in its own word table. */
const WORDS: Record<string, [string, string]> = {
  en: ["The options could not be loaded.", "Try again"],
  fr: ["Les options n'ont pas pu être chargées.", "Réessayer"],
  de: ["Die Optionen konnten nicht geladen werden.", "Erneut versuchen"],
};

export interface ConfiguratorOptions {
  url: string;
  key: string;
  market?: string;
  locale?: string;
}

export function defineConfigurator(options: ConfiguratorOptions, tag = "shop-configurator") {
  if (customElements.get(tag)) return;
  const api = options.url.replace(/\/+$/, "");
  const locale = options.locale ?? document.documentElement.lang;
  const get = (path: string, accept: string) =>
    fetch(api + path, { headers: { Authorization: `Bearer ${options.key}`, Accept: accept, ...(locale && { "Accept-Language": locale }) } });
  const query = (params: Record<string, string | null | undefined>) => {
    const found = new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => !!e[1]));
    return found.size ? `?${found}` : "";
  };
  // Every element runs the same file: asked for once.
  let file: Promise<[string, string]> | undefined;

  // A session that ended by itself. Where the page has `cart.js`, it sees to it.
  const kept = saved(options.key);
  let who = kept.get("customer");
  addEventListener("storage", (event) => {
    if (event.key === `bs.${options.key.slice(-12)}.customer` && event.newValue === null && !(window as any).shop?.cart) forget(options.key);
  });
  document.addEventListener("shop:signin", () => {
    if (who && !kept.get("customer") && !(window as any).shop?.cart) forget(options.key);
    who = kept.get("customer");
  });
  // The basket is shown after an add, except to someone entering job after job.
  document.addEventListener("shop:open-cart", () => void (window as any).shop?.cart?.open());

  const [failed, again] = WORDS[locale.slice(0, 2)] ?? WORDS["en"]!;

  // The shop's look goes with the first message, and its own font files to the document.
  const start: Record<string, unknown> = { url: api, key: options.key, market: options.market, locale: options.locale };

  each({
    tag,
    blank: `<p role="alert">${failed}</p><button type="button" data-do="again">${again}</button>`,
    prefix: `bs.${options.key.slice(-12)}.`,
    start,
    page: ["keep-tags", "ask-tags"],
    observed: ["product", "variant", "line", "order", "need", "layout", "quantity", "token", "signin"],
    file: () =>
      (file ??= (async () => {
        const reply = await get(`/v1/store${query({ locale })}`, "application/json");
        if (!reply.ok) throw new Error("store");
        const store = await reply.json();
        start["brand"] = store.brand;
        for (const font of [store.brand?.font, store.brand?.font_head]) {
          if (!font?.url) continue;
          const family = font.family.split(",")[0].trim().replace(/^["']|["']$/g, "");
          document.fonts.add(new FontFace(family, `url(${JSON.stringify(font.url)})`, { display: "swap" }));
        }
        const found = store.engine?.form;
        if (!found) throw new ReferenceError("no form");
        return [new URL(found.url, `${api}/`).href, found.hash] as [string, string];
      })().catch((error) => {
        file = undefined;
        throw error;
      })),
    // The form is there to read before its app is: the server draws the same first view.
    async first(element) {
      const product = element.getAttribute("product");
      // Drawn for nobody, so not for a signed-in customer, whose prices it would hide.
      const signed = [localStorage, sessionStorage].some((area) => area.getItem(`bs.${options.key.slice(-12)}.customer`));
      if (signed || !product || element.getAttribute("line") || element.getAttribute("order")) return "";
      const asked = query({ market: options.market, variant: element.getAttribute("variant"), locale });
      const reply = await get(`/v1/products/${encodeURIComponent(product)}/configurator${asked}`, "text/html");
      return reply.ok && reply.headers.get("content-type")?.startsWith("text/html") ? reply.text() : "";
    },
    css: ":host{display:block;min-height:20em}",
    lost: (_, element) => element?.getAttribute("href") ?? undefined,
  });
}

/** `<script type="module" src="…/configure.js" data-key="pk_…">`: the tag alone works. */
export function boot(script: HTMLScriptElement | null = document.querySelector("script[data-key]")) {
  if (!script?.dataset["key"]) return;
  defineConfigurator({
    url: script.dataset["api"] ?? new URL(script.src, location.href).origin,
    key: script.dataset["key"],
    ...(script.dataset["market"] && { market: script.dataset["market"] }),
    ...(script.dataset["locale"] && { locale: script.dataset["locale"] }),
  });
}

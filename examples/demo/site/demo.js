// What the demo pages need: reading the API, showing a price, and telling a search engine what
// the page is. The basket, the checkout and the order page are the elements of checkout-ui.js;
// cart.js adds goods and configure.js draws the lens form, all on one basket.
const here = new URLSearchParams(location.search);
export const key = here.get("key");

export const make = (tag, text, attrs = {}) => {
  const node = Object.assign(document.createElement(tag), { textContent: text ?? "" });
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  return node;
};

// A browser drops requests when its machine's network changes (Docker starting a container does
// that), so a read that got no answer, or a passing server error, is asked again.
export async function read(path) {
  for (let tries = 1; ; tries++) {
    try {
      const reply = await fetch(path, { headers: { Authorization: `Bearer ${key}` } });
      if (reply.ok) return await reply.json();
      if (reply.status < 500 && reply.status !== 429) tries = 4;
      throw Object.assign(new Error(`The server answered ${reply.status}.`), { status: reply.status });
    } catch (error) {
      if (tries >= 4) throw error;
      await new Promise((done) => setTimeout(done, tries * 700));
    }
  }
}

/** A call that writes or names a person; the server's own words when it says no. */
export async function call(path, { body, headers = {} } = {}) {
  const reply = await fetch(path, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${key}`, ...(body && { "Content-Type": "application/json" }), ...headers },
    body: body && JSON.stringify(body),
  });
  const answer = await reply.json().catch(() => ({}));
  if (!reply.ok) throw Object.assign(new Error(answer.detail ?? `The server answered ${reply.status}.`), { status: reply.status });
  return answer;
}

/** `/checkout-ui.js`, `/cart.js` or `/configure.js`: the tag alone works. */
export function part(src, failed) {
  return new Promise((done) => {
    const script = make("script", "", { type: "module", src, "data-key": key });
    script.onload = done;
    script.onerror = failed;
    document.head.append(script);
  });
}

/** What every page does first: the basket, and links that keep the key. False without a key. `adds`: the page sells. */
export function start(adds = true) {
  const note = document.getElementById("note");
  if (!key) {
    note.textContent = "Open this page with ?key=pk_… (deploy/demo.sh prints the address).";
    return false;
  }
  if (here.has("key"))
    for (const a of document.querySelectorAll("a[data-keep]")) {
      const address = new URL(a.href);
      address.searchParams.set("key", key);
      a.href = address.href;
    }
  for (const element of document.querySelectorAll("bloodshop-basket, bloodshop-checkout, bloodshop-order"))
    for (const name of ["checkout-url", "continue-url"]) if (element.hasAttribute(name)) element.setAttribute(name, link(element.getAttribute(name)));
  const failed = () => (note.textContent = "The basket could not be loaded.");
  const shown = part("/checkout-ui.js", failed);
  return adds ? part("/cart.js", failed) : shown;
}

let asked = 0;

/** Fills `#products` with what the query finds. */
export async function list(query) {
  const mine = ++asked;
  const note = document.getElementById("note");
  const again = document.getElementById("again");
  again.onclick = () => location.reload();
  try {
    const products = (await read(`/v1/products?${new URLSearchParams(query)}`)).data;
    // The button adds a variant, which only the product itself names.
    const details = await Promise.all(products.map((p) => (p.requires_configuration ? p : read(`/v1/products/${p.handle}`))));
    // A newer search has been asked for meanwhile.
    if (mine !== asked) return;
    const items = products.map((product, at) => {
      const item = make("li");
      const address = link("product.html", { p: product.handle });
      const image = make("img", "", { src: product.image.url, alt: "", width: 200, height: 200 });
      const title = make("h3");
      title.append(make("a", product.title, { href: address }));
      item.append(image, title, make("p", price(product)));
      const single = !product.requires_configuration && details[at].variants.length === 1 && details[at].kind !== "gift_card";
      if (single) {
        const add = make("button", "Add to basket", { type: "button", "aria-label": `Add to basket: ${product.title}` });
        add.dataset.shopAdd = details[at].variants[0].sku;
        item.append(add);
      } else item.append(make("a", "Choose options", { href: address, class: "button", "aria-label": `Choose options: ${product.title}` }));
      return item;
    });
    const found = document.getElementById("products");
    found.replaceChildren(...items);
    found.classList.remove("waiting");
    again.hidden = true;
    // A basket that failed to load has already said so.
    if (!note.textContent.startsWith("The basket")) note.textContent = products.length ? "" : "Nothing matches.";
    if (!query.q && !query.collection && !document.querySelector('script[type="application/ld+json"]'))
      describe(document.querySelector('meta[name="description"]').content, location.pathname, {
        "@context": "https://schema.org",
        "@type": "ItemList",
        itemListElement: products.map((p, at) => ({ "@type": "ListItem", position: at + 1, item: schema(p) })),
      });
  } catch (error) {
    note.textContent = `The products could not be loaded. ${error.message}`;
    again.hidden = false;
  }
}

/** A page of the demo, keeping the key when the address carried it. */
export function link(page, params = {}) {
  const query = new URLSearchParams(params);
  if (key && here.has("key")) query.set("key", key);
  return `${page}${query.size ? `?${query}` : ""}`;
}

export const price = (product) => {
  const unit = product.price.unit;
  if (!unit) return product.price.price_label ?? "";
  return product.requires_configuration ? `From ${unit.display}` : unit.display;
};

const STOCK = { in_stock: "InStock", low_stock: "LimitedAvailability", out_of_stock: "OutOfStock", backorder: "BackOrder" };
export const stock = { in_stock: "In stock", low_stock: "Only a few left", out_of_stock: "Out of stock", backorder: "On back order" };

/** The description, the canonical address and the structured data of a page. */
export function describe(description, address, data) {
  document.querySelector('meta[name="description"]').content = description;
  let canonical = document.querySelector('link[rel="canonical"]');
  if (!canonical) document.head.append((canonical = make("link", "", { rel: "canonical" })));
  canonical.href = new URL(address, location.href).href;
  document.head.append(make("script", JSON.stringify(data), { type: "application/ld+json" }));
}

export function schema(product) {
  const unit = product.price.unit;
  const address = new URL(`product.html?p=${encodeURIComponent(product.handle)}`, location.href).href;
  return {
    "@type": "Product",
    name: product.title,
    url: address,
    ...(product.description && { description: product.description }),
    ...((product.image ?? product.media?.[0]) && { image: new URL((product.image ?? product.media[0]).url, location.href).href }),
    ...(unit && {
      offers: {
        "@type": "Offer",
        url: address,
        price: (unit.amount / 100).toFixed(2),
        priceCurrency: unit.currency,
        availability: `https://schema.org/${STOCK[product.availability.status] ?? "InStock"}`,
      },
    }),
  };
}

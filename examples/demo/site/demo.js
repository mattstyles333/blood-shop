// What both demo pages need: reading the API, showing a price, and telling a search engine what
// the page is. The basket and the forms are the shop's own parts, cart.js and configure.js.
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

/** `/cart.js` or `/configure.js`: the tag alone works. */
export function part(src, failed) {
  const script = make("script", "", { type: "module", src, "data-key": key });
  script.onerror = failed;
  document.head.append(script);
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

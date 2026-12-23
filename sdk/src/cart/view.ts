/**
 * The drawer in its shadow root. The server draws it; this puts its HTML in place without
 * disturbing what has focus, and paints over it what the machine says is shown.
 */
import type { Amount, Said, Screen } from "./engine.ts";

export interface Drawer {
  /** From `store.cart_drawer`. */
  setUp(drawer: string, adding: string, css: string, texts: { code: string; text: string }[]): void;
  /** A cart reply's `drawer`. */
  draw(html: string | DocumentFragment): void;
  /** Puts back the numbers the server last gave. */
  reset(): void;
  /** Reads that HTML without putting it anywhere. */
  read(html: string): DocumentFragment;
  paint(screen: Screen, said: Said[], names: Map<string, Named>): void;
  /** The notices alone, while there is no machine to paint from. */
  say(said: Said[], names: Map<string, Named>): void;
  count(units: number): void;
  /** Rows for what was pressed and no reply holds yet. */
  adding(rows: Screen["adding"], names: Map<string, Named>): void;
  /** The VAT sentence states an amount: it is hidden while a change is not saved. */
  vat(show: boolean): void;
  /** Says the new total aloud; false when now is no time for it. */
  updated(): boolean;
  /** A press: what is said next is said aloud again, the same sentence or not. */
  hush(): void;
  /** The sentence of a code. */
  text(code: string): string | undefined;
  /** Where "See your order" leads, on the shop's own origin. */
  ordered(order: { order_id?: string; order_token?: string } | null): void;
  open(): void;
  close(): void;
  readonly root: ShadowRoot;
  /** Where the clicks and submits of the drawer are heard: it outlives a change of host. */
  readonly box: HTMLElement;
  /** Puts the drawer into another `<shop-cart>`. */
  move(host: Element): void;
}

export interface Named {
  title?: string | undefined;
  image?: string | undefined;
}

const PARTS: [string, string][] = [
  ["[data-basket]", "button"],
  [".drawer", "drawer"],
  [".d-head", "head"],
  [".d-body", "body"],
  [".d-foot", "foot"],
  [".go", "checkout"],
];
/** The notices that lead somewhere: the words of the link. The addresses are every storefront's. */
const LEADS: Record<string, string> = { order_placed: "see_order", check_orders: "account", sign_in: "account" };
const SUMS = ["subtotal", "discount", "shipping", "tax", "total", "due"];
const HOST =
  ":host{display:inline-block;min-width:10em;min-height:48px}:host([data-nowallet=gone]) div.express{display:none}:host([data-nowallet=kept]) div.express{visibility:hidden;max-height:0;margin:0;overflow:hidden;transition:max-height .25s,margin .25s}div.express{max-height:8em}@media(prefers-reduced-motion:reduce){div.express{transition:none!important}}.d-body>.said:empty{display:none}.leaving{display:none}.d-head h2[data-quiet]{outline:0}.said a{display:block;padding:10px 0 0}";

let policy: { createHTML(html: string): any } | undefined;
/** The server's HTML as nodes, under a page that asks for Trusted Types too. */
function parse(html: string): DocumentFragment {
  const types = (globalThis as any).trustedTypes;
  policy ??= types ? types.createPolicy("bloodshop", { createHTML: (s: string) => s }) : { createHTML: (s: string) => s };
  const template = document.createElement("template");
  template.innerHTML = policy!.createHTML(html);
  return template.content;
}

function keyOf(node: Node): string {
  if (!(node instanceof Element)) return "";
  const at = node.getAttribute("data-part") ?? node.getAttribute("data-line") ?? node.getAttribute("data-op") ?? node.id;
  return at ? `${node.tagName}:${at}` : "";
}

/** Makes `now` the same as `next`, keeping the nodes it can, so focus and scroll stay. */
function morph(now: Node, next: Node, focused: Element | null): void {
  if (now.nodeType !== next.nodeType || (now as Element).tagName !== (next as Element).tagName) {
    if (!focused || !now.contains(focused)) now.parentNode!.replaceChild(next, now);
    return;
  }
  if (!(now instanceof Element)) {
    if (now.nodeValue !== next.nodeValue) now.nodeValue = next.nodeValue;
    return;
  }
  const want = next as Element;
  for (const { name } of Array.from(now.attributes)) {
    // What the browser or this file put there stays.
    if (!["open", "part", "data-typed", "data-quiet"].includes(name) && !want.hasAttribute(name)) now.removeAttribute(name);
  }
  for (const { name, value } of Array.from(want.attributes)) {
    if (now.getAttribute(name) !== value) now.setAttribute(name, value);
  }
  if (now instanceof HTMLInputElement) {
    if (now !== focused) now.value = now.getAttribute("value") ?? "";
    return;
  }
  children(now, want, focused);
}

const ours = (node: Node) => node instanceof Element && node.classList.contains("said");

function children(now: Node, next: Node, focused: Element | null): void {
  const byKey = new Map<string, Node>();
  for (const child of Array.from(now.childNodes)) {
    const key = keyOf(child);
    if (key) byKey.set(key, child);
  }
  const past = (node: ChildNode | null): ChildNode | null => {
    while (node && ours(node)) node = node.nextSibling;
    return node;
  };
  let at: ChildNode | null = past(now.firstChild);
  for (const want of Array.from(next.childNodes)) {
    const key = keyOf(want);
    let have: Node | null = key ? (byKey.get(key) ?? null) : at && !keyOf(at) && at.nodeName === want.nodeName ? at : null;
    if (!have) {
      now.insertBefore(want, at);
      continue;
    }
    byKey.delete(key);
    if (have !== at) {
      // Move the others rather than the focused node: moving it would drop focus.
      if (focused && have.contains(focused)) {
        while (at && at !== have) {
          const after: ChildNode | null = at.nextSibling;
          now.appendChild(at);
          at = after;
        }
      } else now.insertBefore(have, at);
    }
    at = past(have.nextSibling);
    // Most of what comes back is what is there already.
    if (!have.isEqualNode(want)) morph(have, want, focused);
  }
  while (at) {
    const after: ChildNode | null = at.nextSibling;
    if (!ours(at)) now.removeChild(at);
    at = after;
  }
}

function safe(address: string | undefined): string {
  if (!address) return "";
  try {
    const url = new URL(address, location.href);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
  } catch {
    return "";
  }
}

export function drawerIn(host: Element): Drawer {
  const shadow = (of: Element) => of.shadowRoot ?? of.attachShadow({ mode: "open" });
  let root = shadow(host);
  const box = document.createElement("div");
  box.className = "sc";
  const live = document.createElement("div");
  live.setAttribute("role", "status");
  live.style.cssText = "position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)";
  root.replaceChildren(box, live);
  let adding: Element | null = null;
  const texts = new Map<string, string>();
  let announced = "";
  let wanted = false;
  let order = "";
  /** The last thing done was a key: only then is a ring drawn round what is focused for you. */
  let keyed = false;
  addEventListener("keydown", () => (keyed = true), true);
  addEventListener("pointerdown", () => (keyed = false), true);
  const toHead = () => {
    const head = $<HTMLElement>(".d-head h2");
    head?.toggleAttribute("data-quiet", !keyed);
    head?.focus({ preventScroll: true });
  };

  /** A number someone is in the middle of typing: nothing writes over it. */
  const typedIn = (input: HTMLInputElement) => input === root.activeElement && !!input.dataset["typed"];
  /** Closing takes focus to the basket button only when the page had not moved it elsewhere. */
  const mayTake = () => {
    const at = document.activeElement;
    return !at || at === document.body || at === root.host || root.host.contains(at);
  };

  const $ = <T extends Element = HTMLElement>(at: string) => box.querySelector<T>(at);
  const panel = () => $<HTMLElement>(".drawer");
  const pops = "popover" in HTMLElement.prototype;

  let styles = "";
  const style = (css: string) => {
    styles = css;
    try {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(css);
      root.adoptedStyleSheets = [sheet];
    } catch {
      const element = root.querySelector("style") ?? root.appendChild(document.createElement("style"));
      element.textContent = css;
    }
  };
  style(HOST);

  const parts = () => {
    for (const [at, name] of PARTS) $(at)?.setAttribute("part", name);
    if (!pops) {
      const p = panel();
      if (p) p.hidden = !wanted;
    }
  };

  const set = (element: Element | null, amount: Amount) => {
    if (!element) return;
    if (amount === false) {
      element.setAttribute("data-checking", "");
      element.textContent = "…";
      return;
    }
    element.removeAttribute("data-checking");
    const text = amount ?? texts.get("on_request") ?? "";
    if (element.textContent !== text) element.textContent = text;
  };

  const row = (id: string, aliases: string[]): HTMLElement | null => {
    for (const each of [id, ...aliases]) {
      const found = $<HTMLElement>(`[data-line="${CSS.escape(each)}"]`);
      if (found) return found;
    }
    return null;
  };

  /** The notices on screen, by all they show: one that stays is not made again. */
  let notes = new Map<string, Element>();
  const say = (said: Said[], names: Map<string, Named>) => {
    const next = new Map<string, Element>();
    const body = $(".d-body");
    let spoken = "";
    const seen = new Set<string>();
    for (const [place, id, code, message] of said) {
      // Nothing is left unsaid: a code with no sentence here says the general one.
      let text = message || texts.get(code) || texts.get("check_basket");
      if (!text) continue;
      const title = place === "item" ? names.get(id)?.title : undefined;
      if (title && !text.startsWith(title)) text = `${title}: ${text}`;
      // Said once, whatever codes it stands for.
      if (seen.has(`${place} ${id} ${text}`)) continue;
      seen.add(`${place} ${id} ${text}`);
      spoken += `${text} `;
      const line = place === "line" ? row(id, []) : null;
      const to = code === "hosted" ? "#checkout" : code === "order_placed" ? order : code === "check_orders" || code === "sign_in" ? "/account" : "";
      const words = code === "hosted" ? text : (texts.get(LEADS[code] ?? "") ?? "");
      const key = JSON.stringify([line && id, code, text, to]);
      let note = notes.get(key);
      if (!note?.isConnected) {
        note = document.createElement("p");
        note.className = line ? "said flag" : code === "order_placed" ? "said box ok" : "said box warn";
        note.textContent = code === "hosted" ? "" : text;
        if (to && words) {
          const link = document.createElement("a");
          link.href = to;
          link.textContent = words;
          if (code === "hosted") link.dataset["checkout"] = "";
          note.append(" ", link);
        }
        if (line) (line.querySelector(".more") ?? line).prepend(note);
        else body?.prepend(note);
      }
      next.set(key, note);
    }
    for (const old of box.querySelectorAll(".said")) if (![...next.values()].includes(old)) old.remove();
    notes = next;
    // A moment later, so that a sentence said again is heard again.
    if (spoken !== announced) {
      announced = spoken;
      setTimeout(() => (live.textContent = announced), 100);
    }
  };

  const drawer: Drawer = {
    get root() {
      return root;
    },
    box,
    move(to) {
      const open = wanted;
      root = shadow(to);
      root.replaceChildren(box, live);
      style(styles);
      // Taking it out closed the popover.
      if (open) drawer.open();
    },
    setUp(html, template, css, list) {
      for (const { code, text } of list) texts.set(code, text);
      adding = parse(template).firstElementChild;
      style(css + HOST);
      if (!box.childElementCount) box.append(parse(html));
      parts();
    },
    read: parse,
    reset() {
      for (const input of box.querySelectorAll<HTMLInputElement>('input[name="quantity"]')) {
        if (!typedIn(input)) input.value = input.getAttribute("value") ?? "";
      }
    },
    draw(html) {
      const focused = root.activeElement;
      const next = typeof html === "string" ? parse(html) : html;
      const open = next.querySelector(".drawer");
      if (open && !pops) (open as HTMLElement).hidden = !wanted;
      const scroll = $(".d-body")?.scrollTop;
      children(box, next, focused);
      // A part left alone keeps what was typed or pressed into it: the server's number wins.
      for (const input of box.querySelectorAll<HTMLInputElement>('input[name="quantity"]')) {
        if (input !== focused) input.value = input.getAttribute("value") ?? "";
      }
      parts();
      const body = $(".d-body");
      if (body && scroll) body.scrollTop = scroll;
      // The focused thing went: stay in the drawer.
      if (focused && !focused.isConnected) toHead();
    },
    count(units) {
      const element = $("[data-count]");
      if (element && element.textContent !== String(units)) element.textContent = String(units);
    },
    adding(rows, names) {
      const list = $(".lines");
      for (const old of box.querySelectorAll<HTMLElement>("[data-adding]")) {
        if (!rows.some(([id]) => id === old.dataset["line"])) old.remove();
      }
      for (const [id, , sku, variant, quantity] of rows) {
        let line = $<HTMLElement>(`[data-adding][data-line="${CSS.escape(id)}"]`);
        if (!line && adding && list) {
          line = adding.cloneNode(true) as HTMLElement;
          line.dataset["line"] = id;
          const named = names.get(sku ?? variant ?? "");
          const title = line.querySelector("[data-title]");
          if (title) title.textContent = named?.title ?? "";
          const src = safe(named?.image);
          if (src) {
            const picture = document.createElement("img");
            picture.className = "pic";
            picture.alt = "";
            picture.src = src;
            line.querySelector(".pic")?.replaceWith(picture);
          }
          list.append(line);
        }
        const count = line?.querySelector("[data-qty]");
        if (count) count.textContent = String(quantity);
      }
      const empty = $<HTMLElement>("[data-empty]");
      if (empty && rows.length) empty.hidden = true;
    },
    paint(screen, said, names) {
      drawer.count(screen.units);
      const list = $(".lines");
      for (const [id, quantity, aliases, , total] of screen.lines) {
        const line = row(id, aliases);
        if (!line) continue;
        if (quantity === 0 && line.contains(root.activeElement)) {
          const rows = [...box.querySelectorAll<HTMLElement>(".line:not(.leaving)")];
          const other = rows[rows.indexOf(line) + 1] ?? rows[rows.indexOf(line) - 1];
          (other?.querySelector("h3") ?? $<HTMLElement>(".d-head h2"))?.focus();
        }
        line.classList.toggle("leaving", quantity === 0);
        set(line.querySelector('[data-amount="line"]'), total);
        const input = line.querySelector<HTMLInputElement>('input[name="quantity"]');
        if (input && quantity && !typedIn(input)) input.value = String(quantity);
        const less = line.querySelector('[data-step="-1"]');
        if (quantity <= 1) less?.setAttribute("aria-disabled", "true");
        else less?.removeAttribute("aria-disabled");
      }
      drawer.adding(screen.adding, names);
      const empty = $<HTMLElement>("[data-empty]");
      if (empty) empty.hidden = screen.units > 0;
      screen.sums.forEach((amount, i) => {
        const name = SUMS[i]!;
        const cells = box.querySelectorAll(`[data-amount="${name}"]`);
        if (name === "discount") {
          // Named rows are the server's; one total cannot be split between them.
          if (cells.length === 1 && amount !== null) set(cells[0]!, amount && `−${amount}`);
          return;
        }
        if (name === "shipping") {
          // While it is checked the last one stays.
          if (amount === false) return;
          const free = amount !== null && /^\D*0([.,]0+)?\D*$/.test(amount);
          cells.forEach((cell) => {
            if (amount !== null) {
              cell.setAttribute("data-chosen", "");
              set(cell, free ? (texts.get("free") ?? amount) : amount);
            } else if (cell.hasAttribute("data-chosen")) {
              // A price that no longer holds goes; what the server wrote instead of one stays.
              cell.removeAttribute("data-chosen");
              set(cell, texts.get("deliv_later") ?? "");
            }
          });
          return;
        }
        cells.forEach((cell) => set(cell, amount));
      });
      set($('[data-amount="recap"]'), screen.sums[box.querySelector('[data-amount="due"]') ? 5 : 4]!);
      say(said, names);
    },
    ordered(placed) {
      const id = placed?.order_id;
      // The token rides after the `#`, which no server or log is sent.
      order = id ? `${document.querySelector("shop-cart")?.getAttribute("base") ?? ""}/orders/${encodeURIComponent(id)}${placed.order_token ? `#token=${encodeURIComponent(placed.order_token)}` : ""}` : "";
    },
    say,
    vat(show) {
      for (const each of box.querySelectorAll<HTMLElement>(".d-foot .recap small, .d-body .tot + .hint")) each.style.visibility = show ? "" : "hidden";
    },
    updated() {
      // Not while someone types: it waits for the next reply.
      if ([...box.querySelectorAll<HTMLInputElement>('input[name="quantity"]')].some(typedIn)) return false;
      const amount = $('[data-amount="recap"]')?.textContent;
      const empty = $<HTMLElement>("[data-empty]");
      const text = empty && !empty.hidden ? empty.querySelector("p")?.textContent : amount && texts.get("updated")?.replace("{x}", amount);
      if (text) {
        // Emptied first, so that the same total is heard again.
        live.textContent = "";
        setTimeout(() => (live.textContent = text), 150);
      }
      return true;
    },
    hush() {
      announced = live.textContent = "";
    },
    text: (code) => texts.get(code),
    open() {
      wanted = true;
      const p = panel();
      if (!p) return;
      if (!pops) p.hidden = false;
      else if (!p.matches(":popover-open")) p.showPopover();
      toHead();
    },
    close() {
      wanted = false;
      const p = panel();
      if (!p) return;
      const back = mayTake();
      if (!pops) p.hidden = true;
      else if (p.matches(":popover-open")) p.hidePopover();
      if (back) $<HTMLElement>("[data-basket]")?.focus({ preventScroll: true });
    },
  };

  // The basket button and Close work by `popovertarget`; focus follows them.
  box.addEventListener(
    "toggle",
    (event) => {
      const p = event.target as HTMLElement;
      if (!p.classList.contains("drawer")) return;
      wanted = p.matches(":popover-open");
      if (wanted) toHead();
      else if (mayTake() && (!root.activeElement || p.contains(root.activeElement))) $<HTMLElement>("[data-basket]")?.focus({ preventScroll: true });
    },
    true,
  );
  box.addEventListener("click", (event) => {
    const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#line-"]');
    if (!link) return;
    event.preventDefault();
    const line = box.querySelector<HTMLElement>(`#${CSS.escape(link.getAttribute("href")!.slice(1))}`);
    line?.scrollIntoView({ block: "nearest" });
    line?.querySelector<HTMLElement>("h3")?.focus({ preventScroll: true });
  });
  box.addEventListener("click", (event) => {
    if (pops) return;
    const button = (event.target as Element).closest("[popovertarget]");
    if (button) wanted && button.closest(".drawer") ? drawer.close() : drawer.open();
  });
  box.addEventListener("input", (event) => {
    (event.target as HTMLElement).dataset["typed"] = "1";
  });
  return drawer;
}

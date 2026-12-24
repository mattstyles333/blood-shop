/**
 * What the wallets of the drawer and of `<shop-express>` need of the page (contract section 18).
 * The drawer's app decides everything (`packages/cart/app/wallets.blood`); here are only the
 * elements, the provider's adapters (`<api>/pay-<provider>.js`) and the browser's locks.
 */
type Tell = (told: unknown) => void;
type Run = (data: any, tell: Tell, box: HTMLElement) => void;

interface Lent {
  api: string;
  tag(): HTMLElement | null;
  /** The drawer is on screen. */
  shown(): boolean;
  /** Tells the app where the places are now. */
  places(places: unknown[], more: { languages: string }): void;
  /** A page can show a wallet: the basket offers one. */
  offered(): boolean;
}

export function wallets(lent: Lent) {
  let ids = new WeakMap<Element, string>();
  const places = new Map<string, HTMLElement>();
  let made = 0;
  let told = false;

  const idOf = (el: HTMLElement) => {
    let id = ids.get(el);
    if (!id) ids.set(el, (id = `w${++made}`));
    places.set(id, el);
    return id;
  };

  /** The row of buttons of a place, with the sentence under it, said aloud. */
  const rowOf = (el: HTMLElement) => {
    let row = el.querySelector<HTMLElement>(":scope > .bs-wallets");
    if (row) return row;
    row = document.createElement("div");
    row.className = "bs-wallets";
    row.style.cssText = "display:flex;gap:8px;width:100%;min-height:48px";
    const said = document.createElement("p");
    said.className = "bs-said";
    said.setAttribute("role", "status");
    said.style.cssText = "margin:0;font:14px/1.4 system-ui,sans-serif";
    el.append(row, said);
    return row;
  };
  const boxOf = (name: string) => {
    const el = places.get(name.split(":")[0]!);
    if (!el) return null;
    const row = rowOf(el);
    let box = row.querySelector<HTMLElement>(`:scope > [data-box="${name}"]`);
    if (!box) {
      box = document.createElement("div");
      box.dataset["box"] = name;
      box.style.cssText = "display:flex;gap:8px;flex:1;min-width:0";
      row.append(box);
    }
    return box;
  };

  const adapter = (provider: string) => {
    let file: Promise<{ inline: Run }> | undefined;
    return (data: any, tell: Tell) => {
      const gone = data.do === "remove";
      // What was never loaded has nothing to take away.
      if (gone && !file) return;
      file ??= import(`${lent.api}/pay-${provider}.js`);
      file.then(
        (each) => {
          const box = boxOf(data.box);
          if (!box) return;
          each.inline(data, tell, box);
          if (gone) box.remove();
        },
        () => {
          file = undefined;
          tell({ is: "failed", box: data.box });
        },
      );
    };
  };

  /** The browser's locks this tab holds, by attempt. A closed or crashed tab frees its own. */
  const mine = new Map<string, () => void>();
  const lock = ({ do: verb, key }: { do: string; key: string }, tell: Tell) => {
    if (verb === "free") {
      mine.get(key)?.();
      return void mine.delete(key);
    }
    const claimed = (locked: boolean | null, was = false) => queueMicrotask(() => tell({ is: "claimed", key, locked, was }));
    if (mine.has(key)) return claimed(true, true);
    try {
      navigator.locks
        .request(`bloodshop.express.${key}`, { ifAvailable: true }, (got) => {
          claimed(!!got);
          return got ? new Promise<void>((release) => mine.set(key, release)) : undefined;
        })
        // Some browsers have them and throw.
        .catch(() => claimed(null));
    } catch {
      claimed(null);
    }
  };

  /** Says where the places are now; nothing while the page has none and never had one. */
  const update = () => {
    const tags = [...document.querySelectorAll<HTMLElement>("shop-express")];
    if (!told && !tags.length && !lent.offered()) return;
    told = true;
    const tag = lent.tag();
    const at = tag?.shadowRoot?.querySelector<HTMLElement>('slot[name="express"]');
    const slotted = tag?.querySelector<HTMLElement>(':scope > [slot="express"]');
    const drawn = at && slotted ? { key: at.dataset["key"] ?? "", declined: at.dataset["declined"] ?? "" } : null;
    const list: object[] = drawn ? [{ id: idOf(slotted!), ...drawn }] : [];
    for (const el of tags) {
      const variant = el.getAttribute("variant") ?? "";
      const sku = el.getAttribute("sku") ?? "";
      list.push(
        variant || sku
          ? { id: idOf(el), variant, sku, quantity: Number(el.getAttribute("quantity") || 1), country: el.getAttribute("country") ?? "" }
          : { id: idOf(el), key: drawn?.key ?? "", declined: drawn?.declined ?? "" },
      );
    }
    lent.places(list, { languages: navigator.languages.join() });
  };

  /** What the app says of a place. */
  const place = ({ id, said, drawn, reset }: { id: string; said?: string; drawn?: boolean; reset?: boolean }) => {
    const el = places.get(id);
    if (!el) return;
    const clear = () => el.querySelectorAll(":scope > .bs-wallets, :scope > .bs-said").forEach((each) => each.remove());
    if (reset) clear();
    if (said !== undefined) rowOf(el).nextElementSibling!.textContent = said;
    if (drawn === true) {
      el.parentElement?.removeAttribute("data-nowallet");
      el.parentElement?.setAttribute("data-drawn", "");
    }
    if (drawn === false) {
      // No wallet after all. In a drawer that is on screen the room stays, so nothing moves under a finger.
      clear();
      if (el.slot !== "express") return void (el.style.minHeight = "0");
      el.parentElement?.removeAttribute("data-drawn");
      el.parentElement?.setAttribute("data-nowallet", lent.shown() ? "kept" : "gone");
    }
  };

  /**
   * The app has forgotten everything: its buttons and sheets go, its locks are freed, and each place
   * gets a new name, so that nothing an older sheet says is heard as a newer one's.
   */
  const reset = () => {
    for (const el of places.values()) {
      for (const box of el.querySelectorAll<HTMLElement>(":scope > .bs-wallets > [data-box]")) {
        const name = box.dataset["box"]!;
        run[name.split(":")[2]!]?.({ do: "remove", box: name }, () => {});
      }
      el.querySelectorAll(":scope > .bs-wallets, :scope > .bs-said").forEach((each) => each.remove());
    }
    places.clear();
    ids = new WeakMap();
    for (const release of mine.values()) release();
    mine.clear();
  };

  const run: Record<string, ReturnType<typeof adapter>> = { stripe: adapter("stripe"), revolut: adapter("revolut"), test: adapter("test") };
  return { adapters: { ...run, lock }, update, place, reset };
}

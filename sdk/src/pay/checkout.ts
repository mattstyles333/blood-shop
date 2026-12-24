/**
 * `<api>/pay.js`: what the server's own checkout pages load where a wallet or card fields can be
 * (contract sections 17 and 18). It passes messages between the page's form and the provider's
 * adapter, `<api>/pay-<provider>.js`; what they say is decided by the server
 * (`src/checkout/wallet.blood`, `src/checkout/inline.blood`).
 */

/** A provider's script that has not come by now is given up (contract section 18). */
const LOAD_MS = 5000;

/** An adapter: one function that copies fields between the messages and the provider's script. */
type Run = (data: any, tell: (told: any) => void, box: HTMLElement) => void;

const adapter = async (provider: string): Promise<Run> => (await import(`${location.origin}/pay-${encodeURIComponent(provider)}.js`)).inline;

/** Sends `data` and waits for its `ready`; whatever comes after it goes to `then`. */
const ready = (run: Run, data: any, box: HTMLElement, then: (told: any) => void = () => {}) =>
  new Promise<any>((done, failed) => {
    const timer = setTimeout(failed, LOAD_MS);
    let is = false;
    run(data, (told) => {
      if (is) return then(told);
      if (told.is === "opened") return;
      clearTimeout(timer);
      if (told.is !== "ready") return failed();
      is = true;
      done(told);
    }, box);
  });

/** A sentence under the buttons, said aloud; empty takes no room. */
function teller(after: Element) {
  const said = document.createElement("p");
  said.setAttribute("role", "status");
  said.style.cssText = "margin:0;font:14px/1.4 system-ui,sans-serif";
  after.after(said);
  return { say: (text: string) => void (said.textContent = text), remove: () => said.remove() };
}

/** The shopper has pressed something: from here on nothing above their finger is taken away. */
let touched = false;
for (const kind of ["pointerdown", "keydown"]) addEventListener(kind, () => (touched = true), { capture: true, once: true });

/**
 * The express wallets of the hosted checkout. The page holds no key, so what an adapter tells is
 * posted through its own form, which carries the form token. `el` is the server's `[data-express]`.
 */
export async function hosted(el: HTMLElement) {
  const form = el.querySelector("form");
  if (!form || el.dataset["mounted"]) return;
  el.dataset["mounted"] = "1";
  const none = () => {
    if (touched) el.style.visibility = "hidden";
    else el.remove();
  };
  const page = form.action.split("?")[0]!;
  const send = async (op: string, more: Record<string, string>) => {
    const data = new URLSearchParams({ t: String(new FormData(form).get("t") ?? ""), op, ...more });
    const reply = await fetch(page, { method: "POST", body: data, credentials: "same-origin" });
    if (!reply.ok) throw new Error("refused");
    return reply.json();
  };
  try {
    const first = await send("express.start", { lang: document.documentElement.lang });
    if (!first.wallets?.length) return none();
    let kept = first.kept;
    const said = teller(el);
    const row = document.createElement("div");
    row.style.cssText = "display:flex;gap:8px;width:100%;min-height:48px";
    form.append(row);
    for (const wallet of first.wallets) {
      const box = document.createElement("div");
      box.style.cssText = "display:flex;gap:8px;flex:1";
      row.append(box);
      let run: Run;
      // From the press that asks to pay, an order may exist: whatever goes wrong after it, the
      // page is read again as the server has it now.
      let asked = false;
      // The press to pay got no reply: what its sheet says ended is not an answer.
      let unheard = false;
      const heard = async (told: any) => {
        // A sheet opened or asking again is a new press; not every provider says `opened`.
        if (told.is === "opened" || told.is === "quote" || told.is === "authorise") unheard = false;
        if (told.is === "opened") return said.say("");
        if (told.is === "authorise") asked = true;
        if (unheard) return;
        if (told.is === "failed" && asked) return location.reload();
        if (told.is !== "quote" && told.is !== "authorise" && told.is !== "ended") return;
        try {
          const reply = await send("express.told", { provider: wallet.provider, kept: JSON.stringify(kept), told: JSON.stringify(told) });
          kept = reply.kept ?? kept;
          if (reply.said) said.say(reply.said);
          if (reply.declined === true) said.say(el.dataset["declined"] ?? "");
          if (reply.tell) run(reply.tell, heard, box);
          if (reply.waiting) return location.reload();
          if (reply.go) location.assign(reply.go);
        } catch {
          // Nothing came back: a sheet that asked is refused.
          unheard = asked;
          if (told.ask) run({ do: "answer", box: "express", ask: told.ask }, heard, box);
          if (!asked) return;
          said.say(el.dataset["lost"] ?? "");
          // The order that press may have made is given up as after a closed sheet, so that the
          // next press is taken. Still unreachable: a reload finds it.
          const closed = JSON.stringify({ is: "ended", box: "express", closed: true });
          const back = await send("express.told", { provider: wallet.provider, kept: JSON.stringify(kept), told: closed }).catch(() => ({}) as any);
          if (back.go) location.assign(back.go);
          else if (back.waiting) location.reload();
        }
      };
      try {
        run = await adapter(wallet.provider);
        await ready(run, wallet.load, box);
        const drawn = await ready(run, wallet.express, box, heard);
        if (!drawn.available) box.remove();
      } catch {
        // Blocked, slow or broken: the ordinary way to pay is there.
        box.remove();
      }
    }
    if (!row.childElementCount) {
      row.remove();
      said.remove();
      return none();
    }
    form.querySelectorAll("button:disabled").forEach((each) => each.remove());
    el.setAttribute("data-drawn", "");
  } catch {
    none();
  }
}

/**
 * One press to pay: card fields right where the shopper presses, before any order exists. `box` is
 * the server's `[data-card]`; its messages go to the provider's adapter as they are, and the form
 * it is in is posted for what comes next (`src/checkout/inline.blood`). A provider with its own
 * button (it asks `authorise`) takes the place of ours.
 */
export async function inline(box: HTMLElement): Promise<void> {
  const form = box.closest("form");
  const { pay: provider, load, card, waiting, lost } = box.dataset;
  const block = form?.querySelector<HTMLElement>("[data-refused]");
  if (!form || !provider || !load || !card || box.dataset["mounted"]) return;
  box.dataset["mounted"] = "1";
  const ours = [...form.querySelectorAll<HTMLButtonElement>("button[type=submit],button:not([type])")].filter((each) => !each.closest("noscript"));
  // Our "Pay", and the way to the provider's page.
  const main = ours.find((each) => each.value === "card") ?? ours[0];
  const other = ours.find((each) => each !== main && each.value === "page");
  let busy = true;
  let ask = 0;
  // The provider's own button got no reply: what its widget says ended is not an answer.
  let unheard = false;
  let run: Run;
  const said = teller(box);
  const free = () => {
    busy = false;
    main?.removeAttribute("aria-disabled");
  };
  const hold = () => {
    busy = true;
    main?.setAttribute("aria-disabled", "true");
  };
  const post = async (more: Record<string, string>) => {
    const data = new URLSearchParams(new FormData(form) as any);
    for (const [name, value] of Object.entries(more)) data.set(name, value);
    const reply = await fetch(form.action, { method: "POST", body: data, credentials: "same-origin" });
    return reply.json();
  };
  const send = (data: any) => run(data, told, box);
  /** The server's page takes this one's place: a new total, or something to put right. */
  const show = (html: string) => {
    const next = new DOMParser().parseFromString(html, "text/html").querySelector(".page");
    if (!next) return location.reload();
    send({ do: "remove", box: "card" });
    document.querySelector(".page")!.replaceWith(next);
    const to = next.querySelector<HTMLElement>("[data-errors]") ?? next.querySelector<HTMLElement>("h1");
    to?.focus();
    to?.scrollIntoView({ block: "start" });
    const fresh = next.querySelector<HTMLElement>("[data-card]");
    if (fresh) void inline(fresh);
    const express = next.querySelector<HTMLElement>("[data-express]");
    if (express) void hosted(express);
  };
  const press = async () => {
    try {
      const reply = await post({ inline: "1", payment_method: "card", told: JSON.stringify({ ask }) });
      if (reply.tell) return send(reply.tell);
      if (ask) send({ do: "answer", box: "card", ask });
      if (reply.go) return location.assign(reply.go);
      show(reply.page);
    } catch {
      // No reply: say so and let them press again. The server gives up an order made by the first
      // press before it makes another.
      unheard = !!ask;
      if (ask) send({ do: "answer", box: "card", ask });
      free();
      said.say(lost ?? "");
    }
  };
  const told = async (got: any) => {
    if (got.is === "checked") {
      if (got.error) return free();
      return press();
    }
    if (got.is === "authorise") {
      ask = got.ask;
      unheard = false;
      hold();
      return press();
    }
    // A `submit` that threw: the order exists, and the server's page knows what became of it.
    if (got.is === "failed") return got.do === "check" ? free() : location.reload();
    if (got.is !== "ended" || unheard) return;
    const { is: _, box: __, ...ending } = got;
    const reply = await post({ op: "payment.ended", provider, told: JSON.stringify(ending) }).catch(() => ({ waiting: true }));
    if (reply.go) return location.assign(reply.go);
    // Not known yet: nothing more can be pressed.
    if (reply.waiting) {
      for (const each of [main, other]) if (each) each.hidden = true;
      return said.say(waiting ?? "");
    }
    const version = form.querySelector<HTMLInputElement>("[name=version]");
    if (version && reply.version) version.value = reply.version;
    const template = block?.nextElementSibling as HTMLTemplateElement | undefined;
    if (reply.declined && block && template) {
      block.replaceChildren(template.content.cloneNode(true));
      block.scrollIntoView({ block: "nearest" });
    }
    free();
  };
  try {
    run = await adapter(provider);
    await ready(run, JSON.parse(load), box);
    const own = !!(await ready(run, JSON.parse(card), box, (told_) => void told(told_))).own;
    if (own && main) main.hidden = true;
    free();
    form.addEventListener("submit", (event) => {
      if ((event.submitter as HTMLButtonElement | null) === other) return;
      event.preventDefault();
      // `checkout.js` would take this as the page's one post.
      event.stopPropagation();
      if (busy || own) return;
      hold();
      ask = 0;
      said.say("");
      block?.replaceChildren();
      send({ do: "check", box: "card" });
    });
  } catch {
    // Blocked, slow or broken: the same button leads to the provider's page.
    said.remove();
    box.replaceChildren();
    if (main && other) {
      main.value = "page";
      other.hidden = true;
    }
  }
}

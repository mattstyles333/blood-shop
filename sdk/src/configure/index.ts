/**
 * `<shop-configurator product="handle" variant="SKU">`: every step of a product with choices
 * (contract section 20). The server says what applies and what it costs; this draws it.
 *
 * `line="line_…"` changes a basket line. `order="ord_…" need="<step>"` answers what an order
 * still waits for. `layout="form"` is the compact form of someone who enters many jobs.
 */
import { asker, random, saved } from "../cart/net.ts";
import { type Answers, type Drawn, draw, el, money } from "./draw.ts";
import { CSS } from "./style.ts";
import { type Say, words } from "./texts.ts";

export interface ConfiguratorOptions {
  url: string;
  key: string;
  market?: string;
  locale?: string;
}

export function defineConfigurator(options: ConfiguratorOptions, tag = "shop-configurator") {
  if (customElements.get(tag)) return;
  const api = options.url.replace(/\/+$/, "");
  const kept = saved(options.key);
  const locale = options.locale ?? document.documentElement.lang;
  const ask = asker(api, options.key, kept, locale);
  const say: Say = words(locale || "en");
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(CSS);
  const query = (params: Record<string, string | undefined>) => {
    const found = new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => !!e[1]));
    return found.size ? `?${found}` : "";
  };
  /** What `cart.js` watches: in other tabs by itself, in this one it is told. */
  const changedCart = () => {
    kept.set("changed", random());
    dispatchEvent(new StorageEvent("storage", { key: `bs.${options.key.slice(-12)}.changed` }));
  };
  const keep = (body: any) => {
    const cart = body?.cart ?? body;
    if (cart?.id) kept.set("id", cart.id);
    if (body?.token) kept.set("token", body.token);
  };
  const create = (lines: unknown[]) => ({ market: options.market, locale: locale || undefined, lines });
  let making: Promise<string | null> | undefined;
  /** The basket's id, made when there is none: an upload needs one. */
  const basket = () =>
    (making ??= (async () => {
      const id = kept.get("id");
      if (id) return id;
      const reply = await ask("POST", "/v1/carts", JSON.stringify(create([])), random());
      if (reply.status !== 201 && reply.status !== 200) return null;
      keep(reply.body);
      changedCart();
      return kept.get("id");
    })().finally(() => (making = undefined)));

  class Configurator extends HTMLElement {
    static observedAttributes = ["product", "variant", "line", "order", "need", "layout"];

    private root = el("div", { class: "c" });
    private status = el("p", { class: "status", role: "status" });
    private drawn: Drawn | undefined;
    private steps: any[] = [];
    private variants: any[] | undefined;
    private variantsOf = "";
    private productTitle = "";
    /** Which step says how many sides the job has, from the configurator. */
    private sides: any = null;
    /** What the drawn form is about: its entries are carried only to a redraw of the same. */
    private about = "";
    private loads = 0;
    private visible: Set<string> | null = null;
    private reply: any = null;
    /** The answers the last reply was for, as text. */
    private asked = "";
    private round = 0;
    private timer: ReturnType<typeof setTimeout> | undefined;
    private tried = false;
    private busy = false;
    private queued = false;
    /** One key for one thing sent: a second press sends the same again. */
    private sent: [string, string] = ["", ""];
    /** The line or need being worked on. */
    private target: any = null;
    private parts: { lines: HTMLElement; total: HTMLElement; lead: HTMLElement; review: HTMLElement; go: HTMLButtonElement; quantity?: HTMLInputElement; reference?: HTMLInputElement } | undefined;

    constructor() {
      super();
      const shadow = this.attachShadow({ mode: "open" });
      shadow.adoptedStyleSheets = [sheet];
      shadow.append(this.root);
    }

    connectedCallback() {
      this.later();
    }

    attributeChangedCallback(_name: string, old: string | null, now: string | null) {
      if (old !== now && this.isConnected) this.later();
    }

    /** One load for however many attributes changed together. */
    private later() {
      if (this.queued) return;
      this.queued = true;
      queueMicrotask(() => {
        this.queued = false;
        void this.load();
      });
    }

    private get order() {
      return this.getAttribute("order");
    }

    private async get(path: string, token?: string): Promise<any> {
      if (!token) {
        const reply = await ask("GET", path);
        return reply.status === 200 ? reply.body : null;
      }
      const reply = await fetch(api + path, { headers: { Authorization: `Bearer ${options.key}`, "Order-Token": token, ...(locale && { "Accept-Language": locale }) } }).catch(() => null);
      return reply?.ok ? reply.json() : null;
    }

    private async load() {
      const round = ++this.loads;
      clearTimeout(this.timer);
      const about = ["product", "line", "order", "need"].map((a) => this.getAttribute(a) ?? "").join("\n");
      const before = about === this.about ? (this.drawn?.read(() => false) ?? {}) : {};
      this.root.classList.toggle("form", this.getAttribute("layout") === "form");
      if (!this.drawn) this.root.replaceChildren(el("p", { class: "note", role: "status" }, say("loading")));
      const found = await this.find().catch(() => null);
      if (round !== this.loads) return;
      if (found === "gone") return this.root.replaceChildren(el("p", { class: "note" }, say("gone")));
      if (!found) {
        const again = el("button", { type: "button" }, say("again"));
        again.addEventListener("click", () => void this.load());
        this.drawn = undefined;
        return this.root.replaceChildren(el("p", { class: "status bad", role: "alert" }, say("failed")), again);
      }
      this.steps = found.steps;
      this.sides = found.sides;
      this.about = about;
      this.reply = null;
      this.visible = null;
      this.asked = "";
      this.tried = false;
      this.build();
      this.drawn!.fill({ ...found.answers, ...before });
      this.change(0);
    }

    /** The steps to draw and the answers to start from. */
    private async find(): Promise<{ steps: any[]; sides?: any; answers: Answers } | "gone" | null> {
      const order = this.order;
      if (order) {
        const token = this.getAttribute("token") ?? undefined;
        const reply = await this.get(`/v1/orders/${order}`, token);
        if (!reply) return null;
        const need = this.getAttribute("need");
        const line = this.getAttribute("line");
        const found = (reply.needs ?? []).find((n: any) => n.field === need && n.input && (!line || n.line_id === line));
        if (!found) return "gone";
        this.target = found;
        return { steps: [{ ...found.input, when: null, available: true, may_defer: false }], answers: {} };
      }
      let answers: Answers = {};
      let variant = this.getAttribute("variant") ?? undefined;
      let product = this.getAttribute("product") ?? "";
      const line = this.getAttribute("line");
      this.target = null;
      if (line) {
        const id = kept.get("id");
        if (!id) return "gone";
        const cart = await this.get(`/v1/carts/${id}`);
        if (!cart) return null;
        const held = cart.lines.find((l: any) => l.id === line);
        if (!held) return "gone";
        this.target = held;
        product ||= held.product?.handle ?? held.product?.id ?? "";
        variant ??= held.variant ?? undefined;
        const private_ = await this.get(`/v1/carts/${id}/lines/${line}/answers`);
        answers = { ...held.answers, ...private_?.answers };
      }
      const chosen = options.market;
      const [doc, info] = await Promise.all([
        this.get(`/v1/products/${encodeURIComponent(product)}/configurator${query({ market: chosen, variant, locale })}`),
        this.variants && this.variantsOf === product ? null : this.get(`/v1/products/${encodeURIComponent(product)}${query({ market: chosen, locale })}`),
      ]);
      if (info) {
        this.productTitle = info.title;
        this.variants = info.variants;
        this.variantsOf = product;
      }
      return doc ? { steps: doc.steps, sides: doc.sides, answers } : null;
    }

    private build() {
      const form = el("form", { novalidate: "" });
      this.drawn = draw(form, this.steps, say, locale, (step, file) => this.upload(step, file), () => this.change(350), this.getAttribute("layout") !== "form");
      const lines = el("ul", { class: "lines" });
      const total = el("p", { class: "total" });
      const lead = el("p", { class: "note" });
      const line = this.getAttribute("line");
      const review = el("dl", { class: "review" });
      const go = el("button", { type: "submit", class: "go" }, say(this.order ? "send" : line ? "save" : this.getAttribute("layout") === "form" ? "next" : "add"));
      this.parts = { lines, total, lead, review, go };
      // Leaving a field may move the page: a press on the button must not miss because of it.
      go.addEventListener("mousedown", (event) => event.preventDefault());
      const sum = el("div", { class: "sum" });
      if (this.getAttribute("layout") === "form" && !this.order) {
        const quantity = el("input", { type: "text", inputmode: "numeric", value: String(this.target?.quantity ?? this.getAttribute("quantity") ?? 1) });
        const reference = el("input", { type: "text", maxlength: "100", value: this.target?.reference ?? "" });
        quantity.addEventListener("change", () => this.change(0));
        this.parts.quantity = quantity;
        this.parts.reference = reference;
        const row = el("div", { class: "row" }, el("label", { class: "field" }, el("span", {}, say("reference")), reference), el("label", { class: "field" }, el("span", {}, say("quantity")), quantity));
        row.style.setProperty("--cols", "3");
        sum.append(row);
      }
      sum.append(review);
      if (!this.order) sum.append(lines, total, lead);
      if (this.target && this.steps.some((s) => s.private)) sum.append(el("p", { class: "note" }, say("again_rx")));
      sum.append(go, this.status);
      form.append(sum);
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        void this.submit();
      });
      this.status.textContent = "";
      this.root.replaceChildren(form);
    }

    private answers(): Answers {
      return this.drawn!.read((step) => !!this.visible && !this.visible.has(step) && !this.steps.some((s) => s.read_from === step && this.visible!.has(s.id)));
    }

    private quantity(): number {
      const typed = Number(this.parts?.quantity?.value ?? this.target?.quantity ?? this.getAttribute("quantity") ?? 1);
      return Number.isInteger(typed) && typed > 0 ? typed : 1;
    }

    private variant(): { sku?: string; variant?: string } {
      const named = this.getAttribute("variant") ?? this.target?.variant ?? this.variants?.[0]?.id;
      if (!named) return {};
      const found = this.variants?.find((v) => v.id === named || v.sku === named);
      return found?.id ? { variant: found.id } : { sku: named };
    }

    private change(wait: number) {
      if (this.order) return this.review();
      this.status.textContent = "";
      this.status.className = "status";
      this.review();
      this.parts?.total.classList.add("stale");
      clearTimeout(this.timer);
      this.timer = setTimeout(() => void this.price(), wait);
    }

    /** Asks what applies and what it costs, until the reply is for what the page holds. */
    private async price(again = 0): Promise<any> {
      const round = ++this.round;
      const answers = this.answers();
      const body = JSON.stringify({ market: options.market, variant: this.getAttribute("variant") ?? this.target?.variant ?? undefined, quantity: this.quantity(), answers });
      if (body === this.asked && this.reply) {
        this.show();
        return this.reply;
      }
      if (this.parts && !this.parts.total.textContent) this.parts.total.textContent = say("checking");
      const product = this.getAttribute("product") || this.target?.product?.handle || "";
      const got = await ask("POST", `/v1/products/${encodeURIComponent(product)}/configure${query({ locale })}`, body);
      if (round !== this.round) return null;
      if (got.status !== 200 || !got.body) {
        this.parts?.total.classList.add("stale");
        this.status.textContent = got.body?.detail ?? say(got.status ? "noPrice" : "offline");
        this.status.className = "status bad";
        return null;
      }
      this.reply = got.body;
      this.asked = body;
      this.visible = new Set(this.reply.visible_steps);
      const dropped = this.drawn!.apply(this.reply);
      if (dropped.length) this.drawn!.note(say("dropped", { what: dropped.join(", ") }));
      // A step that has just appeared or gone changes what is sent.
      if (again < 3 && JSON.stringify(this.answers()) !== JSON.stringify(answers)) return this.price(again + 1);
      this.show();
      const hidden = new Set(this.steps.filter((s) => s.private).map((s) => s.id));
      this.emit("change", {
        answers: Object.fromEntries(Object.entries(this.answers()).filter(([step]) => !hidden.has(step) && !this.steps.some((s) => s.private && s.read_from === step))),
        total: this.reply.line_total,
        complete: this.reply.complete,
        valid: this.reply.valid,
      });
      return this.reply;
    }

    /** What was entered, above the button. */
    private review() {
      this.parts?.review.replaceChildren(...this.drawn!.summary().flatMap(([name, text]) => [el("dt", {}, name), el("dd", {}, text)]));
    }

    private show() {
      const reply = this.reply;
      const parts = this.parts;
      if (!reply || !parts) return;
      // That staff will confirm it is said at the price: it is no fault of the shopper's.
      const problems = reply.problems.filter((p: any) => p.code !== "needs_confirmation").filter((p: any) => this.tried || (p.code !== "required" && this.drawn!.touched(p.field ?? "")));
      this.drawn!.errors(problems);
      // A choice made elsewhere that no longer fits is said where the shopper is.
      const far = problems.find((p: any) => p.code === "not_available" && !(p.field ?? "").startsWith(`answers.${this.drawn!.at()}`));
      if (far && this.drawn!.at()) {
        const step = this.steps.find((s) => far.field === `answers.${s.id}`);
        this.drawn!.note(`${step?.label ?? ""}: ${far.message}`);
      }
      this.review();
      parts.total.classList.remove("stale");
      const note =
        reply.status === "on_request" ? say("onRequest") : reply.status === "sign_in" ? say("signIn") : reply.status === "unavailable" ? say("unavailable") : reply.status === "needs_confirmation" ? say(reply.line_total ? "confirm" : "confirmPrice") : "";
      // A price is shown once it is one that can be bought: every choice it needs is made.
      const choice = new Set(this.steps.filter((s) => s.kind === "choice" || s.kind === "multi_choice").map((s) => `answers.${s.id}`));
      const open = reply.problems.some((p: any) => p.code === "required" && choice.has(p.field));
      parts.lines.replaceChildren(...(open ? [] : this.rows(reply)).map(([label, text]) => el("li", {}, el("span", {}, label), el("span", { class: "price" }, text))));
      parts.total.replaceChildren(el("span", {}, say("total")), el("span", { class: "price" }, (!open && money(reply.line_total, locale)) || "–"));
      const lead = reply.lead_days;
      parts.lead.textContent = open ? say("pick") : [lead ? say(lead.min === lead.max ? "leadOne" : "lead", { min: lead.min, max: lead.max }) : "", note].filter(Boolean).join(". ");
    }

    /** What the total is made of. The product itself is what the choices do not account for. */
    private rows(reply: any): [string, string][] {
      const quantity = this.quantity();
      const chosen = this.sides && (this.answers()[this.sides.step] as string);
      const sides = chosen && this.sides.left.includes(chosen) !== this.sides.right.includes(chosen) ? 1 : 2;
      const times = (l: any) => (l.charge === "line" ? 1 : quantity * (l.charge === "side" ? sides : 1));
      const lines = reply.price_lines.filter((l: any) => l.included || l.amount);
      const rows: [string, string][] = lines.map((l: any) => [l.label, l.included ? say("included") : money({ ...l.amount, amount: l.amount.amount * times(l), display: undefined }, locale)]);
      const total = reply.line_total;
      if (total && lines.length === reply.price_lines.length) {
        const rest = total.amount - lines.reduce((sum: number, l: any) => sum + (l.included ? 0 : l.amount.amount * times(l)), 0);
        if (rest > 0) rows.unshift([this.productTitle || this.target?.title || "", money({ amount: rest, currency: total.currency }, locale)]);
      }
      return rows;
    }

    private emit(name: string, detail: unknown) {
      this.dispatchEvent(new CustomEvent(`shop:${name}`, { detail, bubbles: true, composed: true }));
    }

    private async upload(step: string, file: File) {
      let owner: Record<string, string>;
      const headers: Record<string, string> = { Authorization: `Bearer ${options.key}`, "Content-Type": "application/octet-stream", "Idempotency-Key": random(), ...(locale && { "Accept-Language": locale }) };
      if (this.order) {
        owner = { order: this.order };
        const token = this.getAttribute("token");
        if (token) headers["Order-Token"] = token;
      } else {
        const id = await basket();
        if (!id) return { error: "" };
        owner = { cart: id };
        const token = kept.get("token");
        if (token) headers["Cart-Token"] = token;
      }
      const customer = kept.get("customer");
      if (customer) headers["Customer-Token"] = customer;
      try {
        const reply = await fetch(`${api}/v1/files${query({ ...owner, purpose: step, filename: file.name })}`, { method: "POST", headers, body: file });
        const body = await reply.json();
        return reply.ok ? body : { error: body?.detail ?? "" };
      } catch {
        return { error: "" };
      }
    }

    private async submit() {
      if (this.busy) return;
      this.busy = true;
      const go = this.parts!.go;
      go.setAttribute("aria-busy", "true");
      try {
        await this.send();
      } finally {
        this.busy = false;
        go.removeAttribute("aria-busy");
      }
    }

    private tell(text: string, kind: "ok" | "bad") {
      this.status.textContent = text;
      this.status.className = `status ${kind}`;
    }

    private refused(reply: { status: number; body?: any }) {
      const body = reply.body ?? {};
      const fields: any[] = body.errors ?? body.fields ?? [];
      const first = this.drawn!.errors(fields.map((f) => ({ field: String(f.field).replace(/^.*?answers\./, ""), message: f.message })));
      this.tell(reply.status ? (body.detail ?? say("notAdded")) : say("offline"), "bad");
      this.go(first);
      this.emit("refused", { code: body.code ?? null, message: body.detail ?? null });
    }

    /** The basket is shown, except to someone entering job after job. */
    private opened() {
      if (this.getAttribute("layout") !== "form") void (window as any).shop?.cart?.open();
    }

    /** Takes the shopper to what needs them: the first wrong field, else the message. */
    private go(first: HTMLElement | null) {
      const to = first ?? this.status;
      to.setAttribute("tabindex", first ? (first.getAttribute("tabindex") ?? "0") : "-1");
      to.focus({ preventScroll: true });
      to.scrollIntoView({ block: "center" });
    }

    /** The same key while the same thing is sent. */
    private key(body: string): string {
      if (this.sent[0] !== body) this.sent = [body, random()];
      return this.sent[1];
    }

    private async send() {
      clearTimeout(this.timer);
      this.tried = true;
      if (this.order) return this.answer();
      this.asked = "";
      const checked = await this.price();
      if (!checked) return;
      if (!checked.complete || !checked.valid || checked.status === "unavailable" || checked.status === "sign_in") {
        this.show();
        const faults = checked.problems.filter((p: any) => p.code !== "needs_confirmation");
        const first = this.drawn!.errors(faults);
        const n = new Set(faults.map((p: any) => p.field)).size;
        this.tell(n ? say(n === 1 ? "fixOne" : "fix", { n }) : say(checked.status === "sign_in" ? "signIn" : "unavailable"), "bad");
        this.go(first);
        return;
      }
      const answers = this.answers();
      const reference = this.parts!.reference?.value.trim() || undefined;
      const item = { ...this.variant(), quantity: this.quantity(), answers, reference };
      const line = this.getAttribute("line");
      let id = kept.get("id");
      let reply;
      for (let tries = 0; tries < 2; tries++) {
        const read = id ? await ask("GET", `/v1/carts/${id}`) : null;
        // A basket that could not be read is not one that is gone: starting another would lose it.
        if (read && read.status !== 200 && read.status !== 404) return this.refused(read);
        const cart = read?.status === 200 ? read.body : null;
        const version = cart?.version;
        let method = "POST";
        let path = "/v1/carts";
        let body: string;
        if (line) {
          method = "PATCH";
          path = `/v1/carts/${id}/lines/${line}`;
          body = JSON.stringify({ answers, quantity: item.quantity, reference: this.parts!.reference ? (reference ?? "") : undefined, version });
        } else if (cart && !cart.placed) {
          path = `/v1/carts/${id}/lines`;
          body = JSON.stringify({ version, lines: [item] });
        } else body = JSON.stringify(create([item]));
        reply = await ask(method, path, body, this.key(path + body));
        if (reply.body?.code !== "version") break;
      }
      if (!reply || reply.status < 200 || reply.status >= 300) return this.refused(reply ?? { status: 0 });
      keep(reply.body);
      changedCart();
      if (!line) this.opened();
      this.done(line ? "saved" : "added", item);
    }

    private done(what: "added" | "saved", item: any) {
      this.sent = ["", ""];
      this.tell(say(what), "ok");
      const { answers: _, ...rest } = item;
      this.emit("added", { ...rest, line: this.getAttribute("line") });
      // The daily user goes on with the next job: what usually stays the same stays.
      if (what === "added" && this.getAttribute("layout") === "form") {
        this.drawn!.clear(this.steps.filter((s) => s.kind === "form" || s.kind === "file").map((s) => s.id));
        const { reference, quantity } = this.parts!;
        reference!.value = "";
        quantity!.value = "1";
        this.tried = false;
        this.reply = null;
        this.asked = "";
        const said = this.status.textContent!;
        void this.price().then(() => this.tell(said, "ok"));
        reference!.focus({ preventScroll: true });
      }
    }

    private async answer() {
      const answers = this.drawn!.read(() => false);
      if (!Object.keys(answers).length) {
        this.tell(say("fixOne"), "bad");
        return;
      }
      const body = JSON.stringify({ line: this.target.line_id, answers });
      const headers: Record<string, string> = { Authorization: `Bearer ${options.key}`, "Content-Type": "application/json", "Idempotency-Key": this.key(body), ...(locale && { "Accept-Language": locale }) };
      const token = this.getAttribute("token");
      if (token) headers["Order-Token"] = token;
      const customer = kept.get("customer");
      if (customer) headers["Customer-Token"] = customer;
      const reply = await fetch(`${api}/v1/orders/${this.order}/answers`, { method: "POST", headers, body }).catch(() => null);
      if (!reply?.ok) return this.refused({ status: reply?.status ?? 0, body: await reply?.json().catch(() => null) });
      this.drawn!.errors([]);
      this.parts!.go.hidden = true;
      this.tell(say("sent"), "ok");
      this.emit("added", { order: this.order, need: this.getAttribute("need") });
    }
  }

  customElements.define(tag, Configurator);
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

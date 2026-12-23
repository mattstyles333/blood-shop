/**
 * Draws the steps of a resolved configurator and reads them back. Nothing here decides what
 * applies: the server's reply does, and `apply` shows it.
 */
import type { Say } from "./texts.ts";

export type Answers = Record<string, any>;

export interface Drawn {
  /** The answers as they stand; `skip` leaves a step out. */
  read(skip: (step: string) => boolean): Answers;
  fill(answers: Answers): void;
  /** Visibility and ruled-out options of the server's reply. */
  apply(reply: any | null): string[];
  /** Shows problems by their fields and returns the first control at fault. */
  errors(problems: { field?: string | null; message: string }[]): HTMLElement | null;
  /** What was entered in the forms and attached, to be read over before adding. */
  summary(): [string, string][];
  /** Empties these steps. */
  clear(steps: string[]): void;
  /** Said under the step the shopper is working in. */
  note(text: string): void;
  /** The step the shopper touched last. */
  at(): string;
  /** True once the shopper has used the control of this problem. */
  touched(field: string): boolean;
}

export interface Uploader {
  (step: string, file: File): Promise<{ id: string; filename: string } | { error: string }>;
}

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, ...kids: (Node | string)[]): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  node.append(...kids);
  return node;
}

/** A number as people type it: a typographic minus, a comma, spaces. NaN when it is none. */
export function num(text: string): number {
  const plain = text.replace(/[\u2012-\u2015\u2212]/g, "-").replace(/\s/g, "").replace(",", ".");
  return plain ? Number(plain) : NaN;
}

export function money(value: any, locale: string): string {
  if (!value) return "";
  if (value.display) return value.display;
  // "$", as the amounts the server writes out have it, not "US$".
  const format = new Intl.NumberFormat(locale || undefined, { style: "currency", currency: value.currency, currencyDisplay: "narrowSymbol" });
  return format.format(value.amount / 10 ** (format.resolvedOptions().maximumFractionDigits ?? 2));
}

let made = 0;

interface Control {
  /** `step` or `step.field`. */
  path: string;
  box: HTMLElement;
  input: HTMLElement;
  error: HTMLElement;
}

export function draw(into: HTMLElement, steps: any[], say: Say, locale: string, upload: Uploader, changed: () => void, fold = true): Drawn {
  const uid = `bs${++made}`;
  const controls = new Map<string, Control>();
  const used = new Set<string>();
  const readers = new Map<string, () => unknown>();
  const fillers = new Map<string, (value: any) => void>();
  const appliers: ((reply: any | null) => void)[] = [];
  /** Run when problems are shown: a folded field at fault is opened. */
  const checks: (() => void)[] = [];
  /** Choices the reply took away, as `step: option`. */
  let dropped: string[] = [];
  const shown = new Map<string, HTMLElement>();
  const byId = new Map(steps.map((s) => [s.id, s]));
  /** File steps that stand in for typing a form: drawn inside it. */
  const stands = new Set(steps.map((s) => s.read_from).filter(Boolean));

  const control = (path: string, box: HTMLElement, input: HTMLElement) => {
    const id = `${uid}-${controls.size}-e`;
    const error = el("p", { class: "error", id });
    input.setAttribute("aria-describedby", id);
    box.append(error);
    controls.set(path, { path, box, input, error });
  };
  let last = "";
  const moved = el("p", { class: "status bad moved", role: "status" });
  const summaries = new Map<string, () => [string, string][]>();
  /** What one step's answer changes in another, before the server has said anything. */
  const syncs: (() => void)[] = [];
  const sync = () => {
    for (const run of syncs) run();
  };
  const touch = (path: string) => {
    sync();
    last = path.split(".")[0]!;
    moved.textContent = "";
    used.add(path);
    changed();
  };

  const price = (p: any, side?: boolean) => {
    if (!p) return "";
    if (p.status === "priced") return p.amount?.amount ? `+ ${money(p.amount, locale)}${side || p.charge === "side" ? ` ${say("each")}` : ""}` : say("included");
    if (p.status === "on_request") return say("onRequest");
    if (p.status === "sign_in") return say("signIn");
    return "";
  };

  /** Radios or checkboxes of a choice step. */
  const choices = (step: any, box: HTMLElement) => {
    const many = step.kind === "multi_choice";
    const list = el("div", { class: "options" });
    let open = !fold;
    let answered = false;
    let tapped = false;
    list.addEventListener("pointerdown", () => (tapped = true));
    list.addEventListener("keydown", () => (tapped = false));
    const inputs: [HTMLInputElement, any, HTMLElement][] = [];
    // A radio cannot be unticked, so one that need not be answered offers "none".
    const offered = many || step.required ? step.options : [{ id: "", label: say("none"), available: true }, ...step.options];
    for (const option of offered) {
      const input = el("input", { type: many ? "checkbox" : "radio", name: `${uid}-${step.id}`, value: option.id });
      const why = el("small", { class: "why" });
      const words = el("span", { class: "words" }, el("span", { class: "name" }, option.label));
      if (option.help) words.append(el("small", {}, option.help));
      const cost = !option.price || option.price_when?.length ? "" : price(option.price);
      if (cost) words.append(el("small", { class: "price" }, cost));
      words.append(why);
      const label = el("label", { class: "option" }, input);
      const media = option.media;
      const src = typeof media === "string" ? media : media?.url;
      const colour = media?.color ?? media?.colour ?? media?.swatch;
      if (src) label.append(el("img", { src, alt: "" }));
      else if (colour) {
        const dot = el("span", { class: "swatch" });
        dot.style.background = colour;
        label.append(dot);
      }
      label.append(words);
      list.append(label);
      if ((option.default === true && option.available) || (!option.id && !step.options.some((o: any) => o.default === true))) input.checked = true;
      input.addEventListener("change", () => {
        // On a phone a step answered by a tap folds to its answer. Arrow keys must not fold it.
        if (tapped && fold && !many && matchMedia("(max-width:560px)").matches) {
          open = false;
          answered = true;
          fewer();
          box.parentElement!.scrollIntoView({ block: "nearest" });
        }
        tapped = false;
        touch(step.id);
      });
      inputs.push([input, option, why]);
    }
    // What is recommended stands alone, a long list shows its first four, and an optional one is closed.
    const preselected = () => inputs.some(([i, o]) => i.checked && o.default === true);
    const more = el("button", { type: "button", class: "more" });
    const fewer = () => {
      const twins = new Set(inputs.filter(([i]) => !i.disabled).map(([, o]) => o.label));
      // Ruled out with nothing to say about why: gone. With a reason it stays, unless its namesake applies.
      const applies = inputs.filter(([i, o]) => !(i.disabled && (!o.unavailable_message || twins.has(o.label))));
      const done = answered || preselected();
      const keep = open ? applies.length : done && applies.some(([i]) => i.checked) ? 0 : !step.required ? 0 : applies.length > 5 ? 4 : applies.length;
      let folded = 0;
      inputs.forEach((entry) => {
        const [input] = entry;
        const at = applies.indexOf(entry);
        const hide = at < 0 || (at >= keep && !input.checked);
        input.parentElement!.hidden = hide;
        if (hide && at >= 0) folded++;
      });
      more.hidden = !folded;
      more.textContent = say(done ? "change" : "more", { n: folded });
    };
    more.addEventListener("click", () => {
      open = true;
      fewer();
      (list.querySelector<HTMLInputElement>("input:checked") ?? list.querySelector<HTMLInputElement>("input:not(:disabled)"))?.focus();
    });
    box.append(list, more);
    control(step.id, box, list);
    fewer();
    readers.set(step.id, () => {
      const picked = inputs.filter(([i]) => i.checked && !i.disabled).map(([i]) => i.value);
      return many ? (picked.length ? picked : undefined) : picked[0] || undefined;
    });
    fillers.set(step.id, (value) => {
      for (const [input] of inputs) input.checked = many ? [value].flat().includes(input.value) : input.value === value;
      fewer();
    });
    appliers.push((reply) => {
      const ruled = new Set<string>(reply?.hidden_options ?? []);
      for (const [input, option, why] of inputs) {
        const out = !option.available || ruled.has(`${step.id}.${option.id}`);
        input.disabled = out;
        why.textContent = out ? (option.unavailable_message ?? say("ruled")) : "";
        if (out && input.checked) {
          input.checked = false;
          dropped.push(`${step.label}: ${option.label}`);
        }
      }
      fewer();
    });
  };

  const text = (step: any, box: HTMLElement) => {
    const long = step.max_length > 80;
    const input = long ? el("textarea", { rows: "3" }) : el("input", { type: "text" });
    input.setAttribute("maxlength", String(step.max_length || 2000));
    input.setAttribute("aria-label", step.label);
    input.addEventListener("input", () => touch(step.id));
    box.append(input);
    control(step.id, box, input);
    readers.set(step.id, () => input.value.trim() || undefined);
    fillers.set(step.id, (value) => (input.value = typeof value === "string" ? value : ""));
  };

  const file = (step: any, box: HTMLElement) => {
    let id: string | undefined;
    const input = el("input", { type: "file", accept: (step.accept ?? []).join(","), "aria-label": step.label });
    const note = el("p", { class: "note", role: "status" });
    input.addEventListener("change", async () => {
      const chosen = input.files?.[0];
      id = undefined;
      used.add(step.id);
      if (!chosen) return changed();
      if (step.max_bytes && chosen.size > step.max_bytes) {
        note.textContent = say("big", { mb: Math.floor(step.max_bytes / 1048576) });
        input.value = "";
        return changed();
      }
      note.textContent = say("uploading");
      const reply = await upload(step.id, chosen);
      if (input.files?.[0] !== chosen) return;
      if ("id" in reply) {
        id = reply.id;
        note.textContent = say("uploaded", { name: reply.filename });
      } else {
        note.textContent = `${say("noUpload")} ${reply.error}`;
        input.value = "";
      }
      changed();
    });
    box.append(input, note);
    control(step.id, box, input);
    summaries.set(step.id, () => (id ? [[step.label, input.files?.[0]?.name ?? say("uploaded", { name: "" })]] : []));
    readers.set(step.id, () => id);
    fillers.set(step.id, (value) => {
      id = typeof value === "string" ? value : undefined;
      if (!id) input.value = "";
      note.textContent = id ? say("uploaded", { name: "" }) : "";
    });
  };

  const form = (step: any, box: HTMLElement) => {
    const inputs = new Map<string, HTMLInputElement | HTMLSelectElement>();
    const boxes = new Map<string, HTMLElement>();
    /** `into` takes the problem of a cell, which is too narrow for a sentence. */
    const field = (f: any, label: string, full: string, into?: HTMLElement) => {
      const path = `${step.id}.${f.id}`;
      let input: HTMLInputElement | HTMLSelectElement;
      const wrap = el("div", into ? { class: "cell" } : {});
      const name = el("label", { class: "field" }, el("span", into ? { class: "vh" } : {}, label));
      if (f.kind === "choice") {
        input = el("select", { "aria-label": full }, el("option", { value: "" }, "–"), ...f.options.map((o: any) => el("option", { value: o.id }, o.label)));
        name.append(input);
      } else {
        const number = f.kind === "number";
        input = el("input", { type: "text", "aria-label": full, autocomplete: "off", ...(number && { inputmode: "decimal" }) });
        if (!number) input.setAttribute("maxlength", String(f.max_length || 200));
        const row = el("span", { class: "num" }, input);
        // A phone's decimal keypad has no minus key.
        if (number && f.min !== null && Number(f.min) < 0) {
          const sign = el("button", { type: "button", class: "sign", tabindex: "-1", "aria-label": `${say("sign")}: ${full}` }, "±");
          sign.addEventListener("click", () => {
            const now = num(input.value);
            input.value = Number.isNaN(now) ? "-" : `${now < 0 ? "+" : "-"}${Math.abs(now).toFixed(2)}`;
            input.dispatchEvent(new Event("change"));
          });
          if (into) row.append(sign);
          else row.prepend(sign);
        }
        name.append(row);
      }
      wrap.append(name);
      if (f.help && !into) wrap.append(el("p", { class: "help" }, f.help));
      control(path, into ?? wrap, input);
      if (into) controls.get(path)!.error.dataset["label"] = full;
      input.addEventListener("change", () => {
        if (f.kind === "number") {
          const n = num(input.value);
          if (Number.isFinite(n) && f.min !== null && Number(f.min) < 0) input.value = `${n > 0 ? "+" : ""}${n.toFixed(2)}`;
        }
        touch(path);
      });
      inputs.set(f.id, input);
      boxes.set(f.id, wrap);
      return wrap;
    };

    const typed = el("div");
    const sided = step.fields.some((f: any) => f.side);
    const isPd = (f: any) => /^(right_|left_)?pd$/.test(f.id);
    /** Few prescriptions have these: folded until one is filled in or wrong. */
    const isRare = (f: any) => !!f.folded;
    const key = (f: any) => String(f.id).replace(/^(right|left)_/, "");
    /** The column is named by the eye's row already. */
    const short = (f: any) => {
      const text = f.label.replace(/^(right|left|droit|gauche|rechts|links)\s+/i, "");
      return text.charAt(0).toUpperCase() + text.slice(1);
    };
    const eyes: { side: "right" | "left"; groups: HTMLElement[]; cells: Map<string, HTMLElement> }[] = [];
    const columns: string[] = [];
    const heads = new Map<string, HTMLElement>();
    const extra = el("details", { class: "extra" }, el("summary", {}, say("moreRx")));
    const table = el("div", { class: "rx" });
    if (sided) {
      const main = step.fields.filter((f: any) => f.side && !isPd(f) && !isRare(f));
      for (const f of main) if (!columns.includes(key(f))) columns.push(key(f));
      table.append(el("span"));
      for (const column of columns) {
        const head = el("span", { class: "head", "aria-hidden": "true" }, short(main.find((f: any) => key(f) === column)));
        heads.set(column, head);
        table.append(head);
      }
      for (const side of ["right", "left"] as const) {
        const own = step.fields.filter((f: any) => f.side === side && !isPd(f));
        if (!own.length) continue;
        const title = say(side);
        const errors = el("div", { class: "errors" });
        const line = el("div", { class: "eyeline", role: "group", "aria-label": title }, el("span", { class: "eyename", "aria-hidden": "true" }, say(side === "right" ? "r" : "l")));
        const cells = new Map<string, HTMLElement>();
        for (const column of columns) {
          const f = own.find((x: any) => key(x) === column && !isRare(x));
          const cell = f ? field(f, short(f), `${title}: ${short(f)}`, errors) : el("span");
          cells.set(column, cell);
          line.append(cell);
        }
        line.append(errors);
        table.append(line);
        const groups = [line];
        const rare = own.filter(isRare);
        if (rare.length) {
          const group = el("div", { class: "eye", role: "group", "aria-label": title }, el("p", { class: "title", "aria-hidden": "true" }, title), el("div", { class: "row" }, ...rare.map((f: any) => field(f, short(f), `${title}: ${short(f)}`))));
          extra.append(group);
          groups.push(group);
        }
        eyes.push({ side, groups, cells });
      }
      typed.append(table);
    }
    const rest = step.fields.filter((f: any) => !(sided && f.side && !isPd(f)));
    const below = el("div", { class: "row eye" });
    const rareRest = el("div", { class: "row eye" });
    for (const f of rest) (isRare(f) ? rareRest : below).append(field(f, f.label, f.label));
    if (rareRest.childElementCount) extra.append(rareRest);

    const check = (label: string, on: (checked: boolean) => void) => {
      const input = el("input", { type: "checkbox" });
      input.addEventListener("change", () => {
        on(input.checked);
        changed();
      });
      return [input, el("label", { class: "check" }, input, label)] as const;
    };

    let onePd = true;
    const hasPd = ["pd", "right_pd", "left_pd"].every((id) => inputs.has(id));
    /** Not asked for: by the one-or-two PD choice, or by a step about prism. */
    const off = new Set<string>();
    let hidden = new Set<string>();
    const pds: HTMLInputElement[] = [];
    let same: HTMLInputElement | undefined;
    const layout = () => {
      for (const [id, wrap] of boxes) wrap.hidden = hidden.has(`${step.id}.${id}`) || off.has(id);
      let count = 0;
      for (const column of columns) {
        const gone = eyes.every((eye) => {
          const cell = eye.cells.get(column)!;
          return cell.hidden || !cell.firstChild;
        });
        heads.get(column)!.classList.toggle("gone", gone);
        for (const eye of eyes) eye.cells.get(column)!.classList.toggle("gone", gone);
        if (!gone) count++;
      }
      table.style.setProperty("--n", String(count || 1));
      eyes.forEach((eye, i) => {
        const mine = [...boxes].filter(([id]) => id.startsWith(`${eye.side}_`) && !/_pd$/.test(id));
        const gone = (i === 1 && !!same?.checked) || mine.every(([, wrap]) => wrap.hidden);
        for (const group of eye.groups) group.hidden = gone;
      });
      const inside = [...extra.querySelectorAll<HTMLInputElement>("input,select")].filter((i) => {
        // Hidden inside the section: the section's own state must not decide it.
        const gone = i.closest("[hidden]");
        return !gone || gone === extra || !extra.contains(gone);
      });
      extra.hidden = !inside.length;
      if (inside.some((i) => i.value || i.getAttribute("aria-invalid"))) extra.open = true;
    };
    const setPd = (one: boolean) => {
      onePd = one;
      pds.forEach((p, i) => (p.checked = (i === 0) === one));
      for (const [id, hide] of [["pd", !one], ["right_pd", one], ["left_pd", one]] as const) {
        if (hide) off.add(id);
        else off.delete(id);
      }
      layout();
    };
    const extras = el("div", { class: "checks" });
    const mirror = () => {
      if (!same?.checked) return;
      for (const [id, input] of inputs) {
        const other = inputs.get(id.replace(/^right_/, "left_"));
        if (id.startsWith("right_") && !isPd({ id }) && other) other.value = input.value;
      }
    };
    if (eyes.length === 2) {
      const [input, label] = check(say("same"), () => {
        mirror();
        layout();
      });
      same = input;
      extras.append(label);
      for (const group of eyes[0]!.groups) group.addEventListener("change", mirror);
    }
    typed.append(extras);
    if (hasPd) {
      const pick = el("div", { class: "checks", role: "radiogroup", "aria-label": "PD" });
      for (const [i, kind] of (["onePd", "twoPd"] as const).entries()) {
        const radio = el("input", { type: "radio", name: `${uid}-${step.id}-pd` });
        radio.addEventListener("change", () => {
          setPd(i === 0);
          changed();
        });
        pds.push(radio);
        pick.append(el("label", { class: "check" }, radio, say(kind)));
      }
      typed.append(pick);
      setPd(true);
    }
    typed.append(below, extra);

    /** A step that already asks a thing is not asked again here: the server says which. */
    const asks = (by: any) => by.options.includes(readers.get(by.step)?.());
    // Answering after ordering draws the form alone: what no drawn step asks, the form does.
    const askedLater = step.later_asked_by && byId.has(step.later_asked_by.step) ? step.later_asked_by : undefined;
    const asked = step.fields.filter((f: any) => f.asked_by);

    // How the form is given: typed, as a photo, or after ordering.
    let how = "type";
    const from = step.read_from ? byId.get(step.read_from) : undefined;
    const ways: [string, string][] = [["type", say("type")]];
    if (from) ways.push(["file", say("upload")]);
    if (step.may_defer && !askedLater) ways.push(["later", say("later")]);
    const upbox = el("div");
    if (from) {
      upbox.hidden = true;
      if (from.help) upbox.append(el("p", { class: "help" }, from.help));
      file(from, upbox);
      shown.set(from.id, upbox);
    }
    const radios: HTMLInputElement[] = [];
    let later: HTMLInputElement | undefined;
    const waiting = el("p", { class: "note" }, say("later"));
    waiting.hidden = true;
    const setHow = (way: string) => {
      how = way;
      for (const radio of radios) radio.checked = radio.value === way;
      if (later) later.checked = way === "later";
      typed.hidden = way !== "type";
      upbox.hidden = way !== "file";
      waiting.hidden = !(way === "later" && askedLater);
    };
    // With no upload there is one thing to say, so it is one box to tick.
    if (!from && step.may_defer && !askedLater) {
      const [input, label] = check(say("later"), (on) => setHow(on ? "later" : "type"));
      later = input;
      box.append(label);
    } else if (ways.length > 1) {
      const pick = el("div", { class: "options", role: "radiogroup", "aria-label": say("how") });
      for (const [value, label] of ways) {
        const radio = el("input", { type: "radio", name: `${uid}-${step.id}-how`, value });
        radio.addEventListener("change", () => {
          setHow(value);
          changed();
        });
        radios.push(radio);
        pick.append(el("label", { class: "option" }, radio, el("span", { class: "words name" }, label)));
      }
      box.append(pick);
      setHow("type");
    }
    box.append(waiting, typed, upbox);
    control(step.id, box, typed);
    syncs.push(() => {
      if (askedLater && asks(askedLater) !== (how === "later")) setHow(how === "later" ? "type" : "later");
      let opened = false;
      for (const f of asked) {
        const answer = readers.get(f.asked_by.step)?.();
        const yes = asks(f.asked_by);
        // Unanswered, a value that is there already is never dropped.
        if (yes || !byId.has(f.asked_by.step) || (answer === undefined && inputs.get(f.id)!.value)) off.delete(f.id);
        else off.add(f.id);
        opened ||= yes;
      }
      layout();
      if (opened) extra.open = true;
    });
    checks.push(layout);
    layout();

    readers.set(step.id, () => {
      if (how === "later") return { defer: true };
      if (how === "file") return undefined;
      const out: Answers = {};
      for (const f of step.fields) {
        const input = inputs.get(f.id)!;
        const value = input.value.trim();
        if (!value || off.has(f.id) || boxes.get(f.id)!.hidden) continue;
        const n = num(value);
        out[f.id] = f.kind === "number" && Number.isFinite(n) ? n : value;
      }
      if (same?.checked) {
        for (const id of Object.keys(out)) if (id.startsWith("right_") && !isPd({ id }) && inputs.has(id.replace("right_", "left_"))) out[id.replace("right_", "left_")] = out[id];
      }
      return Object.keys(out).length ? out : undefined;
    });
    summaries.set(step.id, () => {
      if (how === "later") return [[step.label, say("later")]];
      if (how === "file") return [];
      const given = readers.get(step.id)!() as Answers | undefined;
      if (!given) return [];
      const line = (fields: any[], name: (f: any) => string) =>
        fields
          .filter((f) => given[f.id] !== undefined)
          .map((f) => {
            const value = f.kind === "choice" ? (f.options.find((o: any) => o.id === given[f.id])?.label ?? given[f.id]) : inputs.get(f.id)!.value.trim();
            return `${name(f)} ${value}`.trim();
          })
          .join(", ");
      const own = (side: string) => step.fields.filter((f: any) => f.side === side && !isPd(f));
      const rows: [string, string][] = sided ? [[say("right"), line(own("right"), short)], [say("left"), line(own("left"), short)]] : [];
      const pdFields = step.fields.filter(isPd);
      rows.push(["PD", line(pdFields, (f) => (f.id === "pd" ? "" : say(f.id === "right_pd" ? "r" : "l")))]);
      rows.push([step.label, line(step.fields.filter((f: any) => !isPd(f) && (!sided || !f.side)), (f) => f.label)]);
      return rows.filter(([, text]) => text);
    });
    fillers.set(step.id, (value) => {
      if (value?.defer) return setHow("later");
      setHow("type");
      if (same) same.checked = false;
      extra.open = false;
      for (const [id, input] of inputs) input.value = value?.[id] === undefined ? "" : String(value[id]);
      if (hasPd) setPd(value?.right_pd === undefined);
      layout();
    });
    appliers.push((reply) => {
      hidden = new Set<string>(reply?.hidden_fields ?? []);
      layout();
    });
  };

  for (const step of steps) {
    if (stands.has(step.id)) continue;
    const title = el("legend", {}, step.label);
    if (!step.required) title.append(" ", el("span", { class: "opt" }, `(${say("optional")})`));
    const body = el("div", { class: "body" });
    const section = el("fieldset", { class: "step" }, title, body);
    section.hidden = !step.available || step.when !== null;
    if (step.help) body.append(el("p", { class: "help" }, step.help));
    shown.set(step.id, section);
    if (step.kind === "choice" || step.kind === "multi_choice") choices(step, body);
    else if (step.kind === "text") text(step, body);
    else if (step.kind === "file") file(step, body);
    else form(step, body);
    // A form says "send it later" among its ways of answering.
    if (step.may_defer && step.kind !== "form") {
      const input = el("input", { type: "checkbox" });
      input.addEventListener("change", changed);
      body.append(el("label", { class: "check" }, input, say("later")));
      const read = readers.get(step.id)!;
      const fill = fillers.get(step.id)!;
      readers.set(step.id, () => (input.checked ? { defer: true } : read()));
      fillers.set(step.id, (value) => {
        input.checked = !!value?.defer;
        if (!input.checked) fill(value);
      });
    }
    into.append(section);
  }

  return {
    read(skip) {
      const out: Answers = {};
      for (const [step, read] of readers) {
        const value = skip(step) ? undefined : read();
        if (value !== undefined) out[step] = value;
      }
      return out;
    },
    fill(answers) {
      for (const [step, fill] of fillers) if (answers[step] !== undefined) fill(answers[step]);
      sync();
      // A kept upload is shown as the way the form was given.
      for (const step of steps) {
        if (step.read_from && answers[step.read_from] && answers[step.id] === undefined) {
          shown.get(step.id)?.querySelector<HTMLInputElement>('input[value="file"]')?.click();
        }
      }
    },
    apply(reply) {
      const visible = reply ? new Set<string>(reply.visible_steps) : null;
      dropped = [];
      for (const step of steps) {
        const section = shown.get(step.id);
        if (section && !stands.has(step.id)) section.hidden = !step.available || (visible ? !visible.has(step.id) : step.when !== null);
      }
      for (const apply of appliers) apply(reply);
      sync();
      return dropped;
    },
    summary() {
      return [...summaries].filter(([id]) => {
        const box = shown.get(id);
        return !box || !box.hidden;
      }).flatMap(([, rows]) => rows());
    },
    clear(ids) {
      for (const id of ids) fillers.get(id)?.(undefined);
      used.clear();
      sync();
    },
    note(text) {
      moved.textContent = text;
      (shown.get(last) ?? into).append(moved);
    },
    at: () => last,
    errors(problems) {
      const found = new Map<string, string>();
      for (const problem of problems) {
        const path = (problem.field ?? "").replace(/^answers\./, "");
        const at = controls.has(path) ? path : path.split(".")[0]!;
        if (!found.has(at)) found.set(at, problem.message);
      }
      let first: HTMLElement | null = null;
      for (const c of controls.values()) {
        const message = found.get(c.path) ?? "";
        if (c.error.textContent !== message) c.error.textContent = message;
        const target = c.input.matches("input,select,textarea") ? c.input : null;
        if (message) target?.setAttribute("aria-invalid", "true");
        else target?.removeAttribute("aria-invalid");
        if (message) c.input.closest("details")?.setAttribute("open", "");
        if (message && !first) {
          // The first control at fault that can be seen: in a form, its first empty field.
          const all = target ? [target] : [...c.input.querySelectorAll<HTMLElement>("input,select,textarea")];
          const open = all.filter((x) => !x.matches(":disabled") && !x.closest("[hidden]"));
          first = open.find((x) => x.matches("input[type=text],textarea") && !(x as HTMLInputElement).value) ?? open[0] ?? c.box.querySelector<HTMLElement>("input:not(:disabled)");
        }
      }
      for (const run of checks) run();
      return first;
    },
    touched: (field) => used.has(field.replace(/^answers\./, "")),
  };
}

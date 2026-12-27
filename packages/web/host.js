// The one browser host (docs/web.md). The app is in the wasm file: `update` and `view` in Blood.
// This loads it, tells it what happened, puts its HTML in place and does the work it asks for.
// It knows nothing of what the app is about.
const D = document;
const enc = new TextEncoder();
const dec = new TextDecoder();
const ROOM = 1 << 21;
const hex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
const attr = (el, name) => el.getAttribute(name);
let policy;

/** HTML as nodes, under a page that asks for Trusted Types too. */
function parse(html) {
  policy ??= globalThis.trustedTypes?.createPolicy("blood-web", { createHTML: (s) => s }) ?? { createHTML: (s) => s };
  const template = D.createElement("template");
  template.innerHTML = policy.createHTML(html);
  return template.content;
}

// ---- keyed morph ----

const keyOf = (node) => {
  if (node.nodeType != 1) return "";
  const at = attr(node, "data-key") || node.id || attr(node, "data-pay-box");
  return at ? node.nodeName + at : "";
};
const same = (a, b) => a.nodeName == b.nodeName && keyOf(a) == keyOf(b) && (a.nodeType != 1 || (attr(a, "type") == attr(b, "type") && attr(a, "name") == attr(b, "name")));

function patch(old, next, focused) {
  if (old.nodeType != 1) {
    if (old.nodeValue != next.nodeValue) old.nodeValue = next.nodeValue;
    return;
  }
  // `open` is the shopper's on a <details> and `show`'s on a <dialog>; `data-typed` is ours.
  const mine = (name) => (name == "open" && /^(DETAILS|DIALOG)$/.test(old.nodeName)) || name == "data-typed" || name == "data-quiet";
  const was = attr(old, "value");
  // Opened when the app first says so: replacing the node would drop the focus inside it.
  if (next.hasAttribute("data-open") && !old.hasAttribute("data-open")) old.setAttribute("open", "");
  for (const { name, value } of next.attributes) if (!mine(name) && attr(old, name) !== value) old.setAttribute(name, value);
  for (const { name } of [...old.attributes]) if (!mine(name) && !next.hasAttribute(name)) old.removeAttribute(name);
  if (old.nodeName == "INPUT" || old.nodeName == "TEXTAREA") {
    // What the shopper wrote stays until the app draws another value. `data-follow` asks for the
    // drawn one whenever the field is not focused.
    const value = next.nodeName == "TEXTAREA" ? next.value : (attr(next, "value") ?? "");
    const moved = old.nodeName == "TEXTAREA" ? old.defaultValue !== next.value : was !== attr(next, "value");
    const writing = old === focused && old.dataset.typed;
    if ((moved && !writing) || (next.hasAttribute("data-follow") && old !== focused)) {
      if (old.value !== value && old.type != "file") old.value = value;
    }
    if (old.nodeName == "TEXTAREA" && moved) old.defaultValue = value;
    if (old.type == "checkbox" || old.type == "radio") old.checked = next.hasAttribute("checked");
    return;
  }
  // What is inside a payment box is its provider's.
  if (old.hasAttribute("data-pay-box")) return;
  morph(old, next, focused);
  // The attribute alone does not move a choice the user has made.
  if (old.nodeName == "SELECT") for (const option of old.options) option.selected = option.defaultSelected;
}

/** Makes the children of `now` those of `next`, keeping the nodes it can: focus and scroll stay. */
function morph(now, next, focused) {
  const keyed = new Map();
  for (const child of now.childNodes) if (keyOf(child)) keyed.set(keyOf(child), child);
  let at = now.firstChild;
  for (const want of [...next.childNodes]) {
    const key = keyOf(want);
    let have = key ? keyed.get(key) : at;
    while (!key && have && (keyOf(have) || !same(have, want))) have = have.nextSibling;
    if (!have || !same(have, want)) {
      now.insertBefore(want, at);
      continue;
    }
    keyed.delete(key);
    if (have !== at) {
      // The focused node is never moved (that drops focus), nor a payment box (its frame would
      // load again): what is in front of it goes behind.
      if ((focused && have.contains(focused)) || have.matches?.("[data-pay-box]") || have.querySelector?.("[data-pay-box]")) {
        for (const end = have.nextSibling; at && at !== have; ) {
          const after = at.nextSibling;
          now.insertBefore(at, end);
          at = after;
        }
      } else now.insertBefore(have, at);
    }
    patch(have, want, focused);
    at = have.nextSibling;
  }
  while (at) {
    const after = at.nextSibling;
    at.remove();
    at = after;
  }
}

// ---- the app ----

/** One of the browser's storages under a prefix; memory for what it refuses to keep. */
function store(area, prefix) {
  const held = new Map();
  return {
    set(key, value) {
      try {
        if (value === null) window[area].removeItem(prefix + key);
        else window[area].setItem(prefix + key, value);
        held.delete(key);
      } catch {
        held.set(key, value);
      }
    },
    into(out) {
      try {
        const from = window[area];
        for (let i = 0; i < from.length; i++) {
          const name = from.key(i);
          if (name.startsWith(prefix)) out[name.slice(prefix.length)] = from.getItem(name);
        }
      } catch {
        // Only what is in memory.
      }
      for (const [key, value] of held) {
        if (value === null) delete out[key];
        else out[key] = value;
      }
      return out;
    },
  };
}

const compiled = new Map();

/** The file, compiled once however many apps run it. */
function fetched(url, hash) {
  let module = compiled.get(url);
  if (!module) {
    module = (async () => {
      const reply = await fetch(url);
      if (!reply.ok) throw new Error("wasm");
      const bytes = await reply.arrayBuffer();
      if (crypto.subtle && hex(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))) !== hash) throw new Error("hash");
      return WebAssembly.compile(bytes);
    })();
    compiled.set(url, module);
    module.catch(() => compiled.delete(url));
  }
  return module;
}

/**
 * Instantiates the file, refused when it is not the one asked for. Gives `text -> text | null`, and
 * `undefined` when it trapped: a new instance then stands, with nothing in its memory.
 */
async function engine(url, hash) {
  const module = await fetched(url, hash);
  let x, input, output;
  const boot = () => {
    x = new WebAssembly.Instance(module, {}).exports;
    x.__wasm_call_ctors?.();
    input = x.blood_alloc(ROOM, 8) >>> 0;
    output = x.blood_alloc(ROOM, 8) >>> 0;
  };
  boot();
  return (text) => {
    try {
      const sent = enc.encodeInto(text, new Uint8Array(x.memory.buffer, input, ROOM));
      if (sent.read < text.length) return null;
      const n = x.bk_app(input, sent.written, output, ROOM);
      return n < 0 ? null : dec.decode(new Uint8Array(x.memory.buffer, output, n));
    } catch (error) {
      reportError(error);
      boot(); // A trapped instance is never used again.
      return undefined;
    }
  };
}

/**
 * Starts one app. `config`:
 * - `wasm`, `hash`: the app's file and its SHA-256 (or `file`: a promise of `[wasm, hash]`)
 * - `prefix`: of everything kept
 * - `tag`: the custom element it draws in (in its shadow root), made at the end of the page when
 *   there is none
 * - `start`: what the app is told with the first message
 * - `page`: names of attributes any element of the page may say, told in `attrs` with the drawing
 *   element's own; a value other than empty or `true` wins
 * - `css`: the look before the app sends its own
 * - `outside`: a selector of presses outside the root that are the app's
 * - `calls`: names of the public methods; `events` come by `on`
 * - `slots`: names of light-DOM boxes the page's scripts may fill
 * - `adapters`: payment adapters by name, `(data, tell, box)`
 * - `lost(element, host)`: the address to go to for a press when wasm cannot run here
 * - `el`: the one element to draw in (`each` sets it)
 * - `first(element)`: a promise of the first view as the server draws it
 *
 * A first view is `<template shadowrootmode="open"><style>…</style><div class="app" data-state="…">`,
 * in the page's own HTML or from `first`. It stays as it is until the app draws, and `start` gets
 * its `data-state` as `drawn`.
 */
/** Loads a brand's font file for the page, once; a family the page has a face of is left alone. */
export function face(family, url) {
  const name = (text) => text.split(",")[0].replace(/["']/g, "").trim();
  const wanted = name(family);
  if (wanted && ![...D.fonts].some((each) => name(each.family) === wanted)) D.fonts.add(new FontFace(wanted, `url(${JSON.stringify(url)})`, { display: "swap" }));
}

export function start(config) {
  const kept = store("localStorage", config.prefix);
  const stashed = store("sessionStorage", config.prefix);
  const listeners = {};
  const waits = {};
  const queue = [];
  const exposed = {};
  let run, dead, state = "", loading, sheet = "", box, live, root, host, own, open = [];
  let keyed = false;
  // While a press is under way nothing is drawn: what moves under the finger is never clicked.
  let down, late;
  let restarts = 0;
  // Which instance stands, the keyed writes it has not read the answer of, and those a trapped one left.
  let age = 0;
  const unheard = new Set();
  const again = new Map();
  // What the page tells while it is drawn, such as the focus leaving a field that is taken out:
  // told in the same order once the work of that draw is done.
  let drawing, depth = 0;
  const waiting = [];

  // The element is looked for again each time: a framework may draw the page's tag late, or twice.
  const make = () => D.body.appendChild((own = D.createElement(config.tag)));
  /** Takes a first view's box and look into the shadow root. */
  function adopt(from) {
    const view = from.querySelector(".app");
    if (!view) return;
    // The drawn look stands over the placeholder `css`, never over the app's own.
    const drawn = from.querySelector("style")?.textContent;
    if (drawn && (!sheet || sheet === config.css)) sheet = drawn;
    box = view;
  }
  function mount(to) {
    host = to;
    root = to.shadowRoot ?? to.attachShadow({ mode: "open" });
    if (!live) {
      adopt(root);
      if (!box) {
        box = D.createElement("div");
        box.className = "app";
      }
      live = D.createElement("div");
      live.setAttribute("role", "status");
      live.style.cssText = "position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)";
      listen(box);
    }
    root.replaceChildren(box, live);
    style(sheet || config.css || "");
    for (const name of config.slots ?? []) {
      if (to.querySelector(`[slot="${name}"]`)) continue;
      const slot = D.createElement("div");
      slot.slot = name;
      slot.style.cssText = "display:block;flex:1;min-height:48px";
      to.append(slot);
    }
    for (const at of open) show(at, true);
  }
  function style(css) {
    sheet = css;
    try {
      const made = new CSSStyleSheet();
      made.replaceSync(css);
      root.adoptedStyleSheets = [made];
    } catch {
      (root.querySelector("style") ?? root.appendChild(D.createElement("style"))).textContent = css;
    }
  }
  function show(at, on) {
    const el = box.querySelector(at);
    if (!el) return;
    if (el.localName === "dialog") {
      if (!on) el.close();
      // One that was taken out of the page and put back is open but no longer modal.
      else if (!el.matches(":modal")) {
        el.close();
        el.showModal();
      }
    } else if (el.popover != null) el.matches(":popover-open") !== on && el.togglePopover();
    else el.hidden = !on;
  }

  /** Tells the app one thing and carries out what it says, at once when the app is there. */
  function send(type, more, done) {
    if (drawing) return void waiting.push([type, more, done]);
    depth++;
    try {
      tell(type, more, done);
    } finally {
      depth--;
      settle();
    }
  }

  function settle() {
    while (!depth && waiting.length) {
      const [type, more, done] = waiting.shift();
      // A field the app no longer draws is nothing to it.
      if (type !== "leave" || !more.name || box.querySelector(`[name="${CSS.escape(more.name)}"]`)) send(type, more, done);
    }
  }

  function tell(type, more, done) {
    if (!run) {
      if (dead) {
        done?.();
        return lost(more);
      }
      queue.push([type, more, done]);
      return load();
    }
    const message = { ...more, type, url: location.href, now: Date.now(), online: navigator.onLine, seed: hex(crypto.getRandomValues(new Uint8Array(16))), kept: stashed.into(kept.into({})) };
    const answer = run(state + "\n" + JSON.stringify(message));
    done?.();
    // A state that starts with `@` is a mark: the app keeps it in the memory the trap took. It
    // starts again, told what the mark says was lost; not for ever, should the start lead back.
    if (answer === undefined && (state[0] === "@" || restarts)) {
      const lost = Number(state.split(" ")[1]);
      state = "";
      age++;
      for (const write of unheard) again.set(write.sig, write);
      unheard.clear();
      Object.values(waits).forEach(clearTimeout);
      for (const fn of listeners.restart ?? []) fn();
      return type !== "start" && restarts++ < 2 ? begin(lost) : stop();
    }
    if (answer == null) return;
    const one = answer.indexOf("\n");
    const two = answer.indexOf("\n", one + 1);
    state = answer.slice(0, one);
    const work = JSON.parse(answer.slice(one + 1, two < 0 ? undefined : two));
    // What is drawn stands before the work: a focus or an opening finds it.
    const draws = work.filter((each) => each[0] === "style");
    for (const each of draws) carry(each);
    if (two >= 0) draw(answer.slice(two + 1));
    for (const each of work) if (each[0] !== "style") carry(each);
  }

  /** No more restarts: the element says so as the app worded it, and presses go where the page works without. */
  function stop() {
    run = undefined;
    dead = true;
    if (!exposed.broke) return;
    const at = box.querySelector(".d-body") ?? box;
    at.prepend(parse(exposed.broke));
    at.firstElementChild.scrollIntoView({ block: "nearest" });
  }

  /** The first message, and the one after the app's memory was lost. */
  function begin(reloaded) {
    const said = config.el || config.observed ? { ...config.start, attrs: attributes() } : config.start;
    send("start", { start: said, drawn: changed ? "" : (box.dataset.state ?? ""), lang: D.documentElement.lang, reloaded });
  }

  function draw(html) {
    late = down && html;
    if (down) return;
    const focused = root.activeElement;
    drawing = true;
    try {
      morph(box, parse(html), focused);
      for (const at of open) show(at, true);
      // The focused thing went: stay in the app.
      if (focused && !focused.isConnected) box.querySelector("[data-home]")?.focus({ preventScroll: true });
    } catch (error) {
      reportError(error);
    }
    drawing = false;
    settle();
  }

  function carry([kind, a, b, c, d, e, f, g, h]) {
    if (kind === "fetch") void request(a, b, c, d, e, f, g, h);
    else if (kind === "keep") {
      kept.set(a, b);
      if (b === null) stashed.set(a, b);
    } else if (kind === "stash") stashed.set(a, b);
    else if (kind === "title") D.title = a;
    else if (kind === "download") void download(a, b, c, d);
    else if (kind === "upload") void upload(a, b, c, d);
    else if (kind === "wait") {
      clearTimeout(waits[a]);
      // Held back while the pointer or the focus is on what asked for it.
      const fire = () => (box.querySelector(`[data-hold="${CSS.escape(a)}"]:is(:hover,:focus-within)`) ? (waits[a] = setTimeout(fire, 1000)) : send("timer", { name: a }));
      waits[a] = setTimeout(fire, b);
    } else if (kind === "emit") {
      if (config.el) host.dispatchEvent(new CustomEvent(a, { detail: b, bubbles: true, composed: true }));
      for (const fn of listeners[a] ?? []) {
        try {
          fn(b);
        } catch (error) {
          reportError(error);
        }
      }
    } else if (kind === "expose") exposed[a] = b;
    else if (kind === "reload") {
      // A reload that cannot be remembered could go on for ever.
      try {
        sessionStorage.setItem(config.prefix + "reloaded", a);
        location.reload();
      } catch {
        send("call", { name: "noreload" });
      }
    } else if (kind === "go") {
      if (/^https?:|^[/#?]/.test(a)) location.assign(a);
    } else if (kind === "focus") {
      // Never taken from the page: only from the app, or from nowhere.
      const at = D.activeElement;
      if (at && at !== D.body && at !== host && !host.contains(at)) return;
      const el = box.querySelector(a);
      el?.toggleAttribute("data-quiet", !keyed);
      el?.focus({ preventScroll: !el.matches("h3,a,[data-scroll],[aria-invalid],[aria-invalid] *") });
    } else if (kind === "show") {
      open = b ? [a] : open.filter((at) => at !== a);
      show(a, b);
    } else if (kind === "say") {
      // Emptied first, so that the same sentence is heard again.
      live.textContent = "";
      if (a) setTimeout(() => (live.textContent = a), 100);
    } else if (kind === "tell") channel?.postMessage(a);
    else if (kind === "style") style(a);
    else if (kind === "font") face(a, b);
    else if (kind === "pay") {
      const at = b?.box ? box.querySelector(`[data-pay-box="${CSS.escape(b.box)}"]`) : null;
      config.adapters?.[a]?.(b, (result) => send("pay", { name: a, result }), at);
    }
  }

  async function request(id, method, url, headers, body, limit, makes, over) {
    const born = age;
    let write;
    if (headers["Idempotency-Key"]) {
      // The same write once more after a restart goes as it went: the server answers it and does not
      // redo it. The `version` it names does not count: the app has read a newer one since.
      const sig = `${method} ${url} ${body.replace(/"version":\d+,?/, "")}`;
      write = again.get(sig) ?? { sig, key: headers["Idempotency-Key"], body };
      again.delete(sig);
      headers["Idempotency-Key"] = write.key;
      body = write.body;
      unheard.add(write);
    }
    // Another tab, or another part of this page, has kept one since.
    const taken = () => !!makes && (kept.into({})[makes] ?? "") !== over;
    let asked;
    const ask = async () => {
      asked = true;
      let status = 0;
      let text = "";
      // An instance that is gone asked: the one that stands numbers its requests afresh.
      if (born !== age) return;
      if (!taken()) {
        const stop = new AbortController();
        const timer = setTimeout(() => stop.abort(), limit);
        try {
          const reply = await fetch(url, { method, headers, body: body || undefined, signal: stop.signal });
          text = await reply.text();
          status = reply.status;
        } catch {
          // Nothing came back.
        } finally {
          clearTimeout(timer);
        }
        if (born !== age) return;
      }
      // Looked at again: not every browser locks. The app keeps what came before this returns.
      send("reply", taken() ? { id, status: 0, body: "", taken: true } : { id, status, body: text });
      unheard.delete(write);
    };
    if (!makes || !navigator.locks) return ask();
    try {
      // The React package makes its baskets under this name too.
      await navigator.locks.request(`${config.prefix}begin`, ask);
    } catch (error) {
      // A page that may not lock asks without.
      if (asked) throw error;
      return ask();
    }
  }

  /** POSTs the file picked in the field `name`, as it is. */
  async function upload(id, url, headers, name) {
    const born = age;
    const file = box.querySelector(`input[type=file][name="${CSS.escape(name)}"]`)?.files[0];
    let status = 0;
    let body = "";
    try {
      if (file) {
        const reply = await fetch(url, { method: "POST", headers, body: file });
        body = await reply.text();
        status = reply.status;
      }
    } catch {
      // Nothing came back.
    }
    if (born === age) send("reply", { id, status, body });
  }

  async function download(id, url, headers, name) {
    const born = age;
    let status = 0;
    let body = "";
    try {
      const reply = await fetch(url, { headers });
      if (reply.ok) {
        const link = D.createElement("a");
        link.href = URL.createObjectURL(await reply.blob());
        link.download = name;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 60000);
      } else body = await reply.text();
      status = reply.status;
    } catch {
      // Nothing came back.
    }
    if (born === age) send("reply", { id, status, body });
  }

  /** What an element and those around it say: `data-*`, the nearest winning. */
  function about(el) {
    const data = {};
    for (let at = el; at && at !== box; at = at.parentElement) {
      for (const [name, value] of Object.entries(at.dataset)) data[name] ??= value;
    }
    const form = el.closest("form");
    const fields = {};
    if (form) for (const [name, value] of new FormData(form)) fields[name] = value;
    return { data, fields, name: el.name ?? "", value: el.value ?? "", href: el.getAttribute("href") ?? "", form: !!form, key: keyed, size: el.files?.[0]?.size };
  }

  const busy = (el) => {
    el.setAttribute("aria-busy", "true");
    el.style.opacity = "0.6";
    // One frame is painted busy even when the app answers at once.
    return () =>
      requestAnimationFrame(() =>
        setTimeout(() => {
          el.removeAttribute("aria-busy");
          el.style.opacity = "";
        }),
      );
  };

  // A select, checkbox, radio or file: told by `change`, never by `input` or `leave`.
  const choice = (el) => el.matches("select,[type=checkbox],[type=radio],[type=file]");

  function listen(at) {
    // Before the focus leaves a field; the click comes in the same task as `mouseup`.
    at.addEventListener("mousedown", () => (down = true), true);
    addEventListener("mouseup", () => setTimeout(() => ((down = false), late && draw(late))), true);
    at.addEventListener("click", (event) => {
      down = false;
      const el = event.target.closest("button,a[href^='#'],[data-on]");
      if (!el || event.button || event.metaKey || event.ctrlKey) return;
      // A submit button is heard as its form's submit; a popover's button is the browser's.
      if (el.type === "submit" && el.form) return;
      if (el.localName === "a") event.preventDefault();
      send("press", about(el), run ? undefined : busy(el));
    });
    at.addEventListener("submit", (event) => {
      const by = event.submitter;
      // Closing its dialog is the browser's work.
      if ((by?.getAttribute("formmethod") ?? attr(event.target, "method")) === "dialog") return;
      event.preventDefault();
      send("submit", about(by ?? event.target), run || !by ? undefined : busy(by));
    });
    at.addEventListener("input", (event) => {
      const el = event.target;
      if (choice(el)) return;
      el.dataset.typed = "1";
      if (el.hasAttribute("data-live")) send("input", about(el));
    });
    at.addEventListener("change", (event) => {
      const el = event.target;
      if (choice(el)) send("change", { ...about(el), checked: !!el.checked });
    });
    at.addEventListener("focusout", (event) => {
      const el = event.target;
      if (!el.dataset.typed) return;
      const told = about(el);
      delete el.dataset.typed;
      if (!el.hasAttribute("data-live")) send("leave", told);
    });
    at.addEventListener(
      "toggle",
      (event) => {
        const el = event.target;
        if (!el.matches("[popover]")) return;
        const on = el.matches(":popover-open");
        const id = "#" + el.id;
        open = on ? [id] : open.filter((each) => each !== id);
        send("toggle", { ...about(el), open: on });
      },
      true,
    );
    // Tab goes round inside an open popover dialog.
    at.addEventListener("keydown", (event) => {
      const el = event.key === "Tab" && event.target.closest("[role=dialog]");
      if (!el) return;
      const all = [...el.querySelectorAll("a,button:enabled,input")].filter((x) => x.checkVisibility());
      const i = all.indexOf(root.activeElement);
      // The heading, which is no stop, counts as before the first.
      const to = event.shiftKey ? i < 1 && all.at(-1) : i === all.length - 1 && all[0];
      if (to) {
        event.preventDefault();
        to.focus();
      }
    });
    // A file dropped on a file field: a browser does not do this itself inside a shadow root.
    const dropOn = (event) => event.dataTransfer?.types.includes("Files") && event.target.matches?.("input[type=file]:enabled");
    at.addEventListener("dragover", (event) => {
      if (dropOn(event)) event.preventDefault();
    });
    at.addEventListener("drop", (event) => {
      if (!dropOn(event)) return;
      event.preventDefault();
      event.target.files = event.dataTransfer.files;
      event.target.dispatchEvent(new Event("change", { bubbles: true }));
    });
    // A dialog closed by Escape, a form or `show`. `close` does not bubble.
    at.addEventListener(
      "close",
      (event) => {
        const el = event.target;
        if (el.localName !== "dialog" || el.open) return;
        open = open.filter((each) => !el.matches(each));
        send("toggle", { ...about(el), open: false });
      },
      true,
    );
  }

  /** Puts the server's first view in place, unless something is drawn already. */
  async function firstView() {
    try {
      const html = await config.first(host);
      if (run || box.firstChild) return;
      const view = parse(html).querySelector("template")?.content;
      if (!view) return;
      const old = box;
      adopt(view);
      if (box === old) return;
      listen(box);
      old.replaceWith(box);
      style(sheet);
    } catch {
      // The app draws it itself.
    }
  }

  /** Wasm cannot run: the press leads where the page works without script. */
  function lost(more) {
    const to = config.lost?.(more, host);
    if (to) location.assign(to);
  }

  /** Fetches the app: when the page is idle, or at the first press. */
  function load() {
    loading ??= (async () => {
      try {
        const drawing = config.first && !box.firstChild && firstView();
        const [wasm, hash] = config.wasm ? [config.wasm, config.hash] : await config.file();
        const made = await engine(wasm, hash);
        await drawing;
        run = made;
      } catch (error) {
        // Not to be had now: asked again at the next press. Cannot run here: never again.
        loading = undefined;
        dead = error instanceof WebAssembly.CompileError || error instanceof ReferenceError;
        // Nothing drawn yet: say so, with a button that tries again.
        if (!box.firstChild && config.blank) box.innerHTML = config.blank;
        // Offline, the presses wait; else each leads where it works without script.
        if (dead || navigator.onLine)
          for (const [, more, done] of queue.splice(0)) {
            done?.();
            lost(more);
          }
        return;
      }
      let reloaded = 0;
      try {
        reloaded = Number(sessionStorage.getItem(config.prefix + "reloaded"));
        sessionStorage.removeItem(config.prefix + "reloaded");
      } catch {
        // It was not reloaded by us.
      }
      const early = queue.splice(0);
      begin(reloaded);
      for (const [type, more, done] of early) send(type, more, done);
    })();
    return loading;
  }

  let channel;
  try {
    channel = new BroadcastChannel(config.prefix);
    channel.onmessage = (event) => run && send("tabs", { text: String(event.data) });
  } catch {
    // Tabs find out on their next request.
  }
  // What asks to know of presses elsewhere is told of them.
  addEventListener("click", (event) => {
    const at = box.querySelector("[data-away]");
    if (at && !event.composedPath().includes(at)) send("away");
  }, true);
  addEventListener("online", () => send("online"));
  addEventListener("offline", () => run && send("offline"));
  addEventListener("pageshow", (event) => event.persisted && run && send("back"));
  addEventListener("hashchange", () => run && send("url"));
  // Who is looking changed, or the page says to read again: here, or in another tab.
  const refresh = () => run && send("refresh");
  D.addEventListener("shop:refresh", refresh);
  addEventListener("storage", (event) => event.key === `${config.prefix}customer` && refresh());
  addEventListener("keydown", () => (keyed = true), true);
  addEventListener("pointerdown", () => (keyed = false), true);

  mount(config.el ?? D.querySelector(config.tag) ?? make());
  if (!config.el && !customElements.get(config.tag)) {
    customElements.define(
      config.tag,
      class extends HTMLElement {
        connectedCallback() {
          if (this !== host && this !== own && (host === own || !host.isConnected)) {
            const old = host;
            mount(this);
            if (old === own) old.remove();
          }
        }
        disconnectedCallback() {
          queueMicrotask(() => this === host && !this.isConnected && mount(D.querySelector(config.tag) ?? make()));
        }
      },
    );
  }

  /** The page's own buttons that are the app's. */
  const outside = (selector) =>
    D.addEventListener("click", (event) => {
      const el = event.target.closest?.(selector);
      if (!el || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey) return;
      // Where wasm cannot run, the page's link or form does its own work; a button has neither.
      if (dead) return void (el.closest("a[href],form") || lost(about(el)));
      event.preventDefault();
      send("press", { ...about(el), outside: true }, busy(el));
    });
  if (config.outside) outside(config.outside);

  if (config.el) void load();
  else if ("requestIdleCallback" in window) requestIdleCallback(() => void load(), { timeout: 2000 });
  else setTimeout(() => void load(), 200);

  const page = () => {
    const said = {};
    for (const name of config.page ?? []) {
      const all = [...D.querySelectorAll(`[${name}]`)].map((at) => attr(at, name));
      if (all.length) said[name] = all.find((value) => value && value !== "true") ?? "";
    }
    return said;
  };
  const attributes = () => ({ ...Object.fromEntries(Array.from(host.attributes, (a) => [a.name, a.value])), ...page() });
  let changing, changed;

  const api = {
    outside,
    ready: load,
    /** The element's attributes changed: told once however many did. */
    attrs() {
      // Before the app is there, `start` says them, and a first view of the old ones is not used.
      if (!run) return void (changed = true);
      if (changing) return;
      changing = true;
      queueMicrotask(() => {
        changing = false;
        send("attrs", { attrs: attributes() });
      });
    },
    get: (name) => exposed[name],
    on(event, fn) {
      (listeners[event] ??= new Set()).add(fn);
      return () => void listeners[event].delete(fn);
    },
  };
  if (config.page) {
    let was = JSON.stringify(page());
    // Before the app is there, `start` says them.
    new MutationObserver(() => {
      const now = JSON.stringify(page());
      if (now !== was && run) api.attrs();
      was = now;
    }).observe(D.documentElement, { subtree: true, childList: true, attributeFilter: config.page });
  }
  for (const name of config.calls ?? []) api[name] = (...args) => send("call", { name, args });
  return api;
}

/**
 * One app for each element of `config.tag`, and none when the page has none. `observed` names the
 * attributes whose change is told as an `attrs` message; `start` gets all of them as `attrs`.
 */
export function each(config) {
  if (customElements.get(config.tag)) return;
  const apps = new WeakMap();
  customElements.define(
    config.tag,
    class extends HTMLElement {
      static observedAttributes = config.observed ?? [];
      connectedCallback() {
        if (!apps.has(this)) apps.set(this, start({ ...config, el: this }));
      }
      attributeChangedCallback(_name, old, now) {
        if (old !== now) apps.get(this)?.attrs();
      }
    },
  );
}

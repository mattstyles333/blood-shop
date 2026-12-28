# Parts in the browser (`packages/web`)

A part of the page is an app in Blood: `update(state, message) -> (state, effects)` and
`view(state) -> html`, compiled to WebAssembly. The server draws the first picture with the same
`view`. `host.js` is the only JavaScript: it loads the file, sends messages, puts the HTML in place
and does the work. It knows nothing of what the app is about, so nothing about one app goes in it.

## A counter

```blood
namespace browser.counter_file

fn view(n: i64) -> str { "<button data-do=add>$n</button>" }

@export("bk_app")
pub fn bk_app(input: [u8], mut out: [u8]) -> i32 {
    let answer: str = try {
        let (state, m) = web.read(str.from_utf8_lossy(input))?
        let n: i64 = std.num.parse_i64(state) ?? 0i64
        if m.kind == "press" && web.of(m.body, "data", "do") == "add" { n += 1i64 }
        web.answer("$n", [], .Some(view(n)))
    } catch {
        web.Unreadable => "",
    }
    web.put(answer, mut out)
}
```

The package needs `Dep { name: "web", … }` and `ffi: Ffi { symbols: ["bk_*"] }`. On the page:

```js
import { start } from "./host.js";
start({ tag: "shop-counter", prefix: "bs.counter.", wasm: "/engine/<hash>.wasm", hash: "<sha-256>" });
```

Views escape what they write: use `cart.html` or anything that does.

## State

Between two calls the host keeps one line of text and never reads more of it than its first mark.
Empty means: just started. An app keeps its state one of two ways.

**In the line**, as the counter does: encode what you need into it (no newline). It survives a
trap, and every message pays for writing and reading it.

**In the file's memory**, as the drawer and the lens form do. `web.held(line)` takes the state out of its box (a
`std.hot` handle, so no `unsafe` and no pointer), `web.keep(handle, state, lost)` puts it back and
gives the line `@<box> <lost>`. Each app on a page has its own instance, so elements and tabs do
not share a box. Nothing is written or parsed between two messages; only what must outlive the
page goes to storage (`Keep`, `Stash`).

A trap leaves nothing half done: the box is empty while the app runs, and the host throws the
instance away. When the line starts with `@`, the host then sends `start` again with `reloaded`
set to `<lost>`, the number the app would want to hear for what was in memory (the drawer: 3 when
changes were not saved, 4 when a checkout may be out; the lens form: 0, it starts from the
page's attributes, and what was typed is lost). A mark that names no box is answered with
nothing until a `start`.

What the host does around a restart:

- A write with an `Idempotency-Key` whose answer the app had not read is kept: the same method,
  address and body (whatever `version` it names) sent again goes with the first key and body, so
  the server gives its first answer and nothing is done twice.
- A reply to a request of the instance before is dropped, and its timers are cleared.
- The `restart` listeners are called, so `cart.js` rejects the page's pending `token()`, `use()` and
  wallet `pay()`.
- It restarts twice at most. At the third trap the element shows what the app exposed as `broke`
  (a sentence and a link that reloads the page, in the shop's language; the lens form words it at
  `start`, the drawer from the texts its first reply brings), and presses
  behave as where wasm cannot run: the drawer's Checkout then asks for the hosted checkout of the
  kept basket itself (`cart.js`).

## One of a kind over all tabs

A `Fetch` with `makes` (a kept name, the basket's `id`) goes one at a time over all tabs, under the browser
lock `<prefix>begin` that the React package takes too, and only while `over` is what is kept under
that name. When something else is, the `reply` has `taken: true`: read `m.kept` and use that one.

## Messages

`web.read` gives `kind`, `now`, `online`, `seed` (random) and `body`. `m.kept(key)` reads storage
as it is now. Every message has the page's address as `url` in its body.

| kind | when | in the body |
|---|---|---|
| `start` | first | `start` (the config's), `lang`, `reloaded` (what `Reload` was given, else 0) |
| `press` | a button, `[data-on]` or `#` link; with `outside`, a press on the page | `data`, `fields`, `name`, `value`, `href`, `key` (by keyboard) |
| `submit` | a form in the root | the same, of the button that sent it |
| `input` | each change to a field marked `data-live` (a search box); no `leave` follows | the same |
| `change` | a select, checkbox or radio; no `leave` follows | the same and `checked` |
| `leave` | a field that was typed in is left | the same |
| `toggle` | a popover opened or closed; a dialog closed (Escape, a `method="dialog"` form or `Show`) | the same and `open` |
| `url` | the address's `#` changed (Back, a typed address, `Go("#…")`) | |
| `reply` | the answer to a `Fetch` | `id`, `status` (0: none), `body` |
| `timer` | a `Wait` is over | `name` |
| `online`, `offline`, `back` | the network; back from the back/forward cache | |
| `tabs` | another tab's `Tell` | `text` |
| `call` | a public method | `name`, `args` |
| `pay` | an adapter's answer | `name`, `result` |

What the page tells while the app's HTML is put in place (a focused field that is taken out is left)
waits, in its order, until the effects of that answer are done. A `leave` of a field that is no
longer drawn is dropped.

A `#` link is a `press`: answer `Go("#…")` and a `url` message follows.

`data` holds every `data-*` of the element and of those around it, the nearest winning.

## Effects

They run in order after the new HTML is in place (`Style` before).

| effect | does |
|---|---|
| `Fetch(Request)` | a request; answered by `reply` |
| `Download { id, url, headers, name }` | GET, saved as `name`; answered by `reply`: `body` empty when saved, the text when the status is not 2xx, status 0 when nothing came |
| `Keep { key, value }` | `localStorage` under the prefix; comes back in `kept` |
| `Stash { key, value }` | the same in `sessionStorage`; wins over a kept value. For what must not outlive the tab, such as a secret key |
| `Forget(key)` | drops it from both |
| `Wait { name, ms }` | `timer` after `ms`; the same name replaces the wait |
| `Emit { name, detail }` | an event to the page, also fired on the app's element (bubbles, composed) |
| `Upload { id, url, headers, field }` | POST the file picked in the input named `field`; a `reply` follows |
| `Expose { name, value }` | a value the page reads with `get` |
| `Reload(why)`, `Go(url)` | load again, or go |
| `Title(text)` | `document.title` |
| `Focus(selector)` | focus in the root |
| `Show { at, open }` | a popover, a `<dialog>` (modal) or else `hidden` |
| `Say(text)` | read aloud |
| `Tell(text)` | `tabs` in the other tabs |
| `Style(css)` | the app's stylesheet |
| `Pay { adapter, data }` | a payment adapter, at once |

Storage the browser refuses is held in memory for the page's life.

## One app for each element

`each(config)` defines `config.tag` and runs an app for every element of it, none when there is
none. `start` gets the element's attributes as `attrs`; a change of one in `observed` is an
`attrs` message.

## A first view from the server

`<template shadowrootmode="open"><style>…</style><div class="app" data-state="…">…` inside the
element is shown by the browser before any script; `config.first(element)` can fetch the same text
instead. The host leaves it until the app draws and gives `data-state` to `start` as `drawn`, so
that the app starts where the server left off. The lens form's `data-state` is the configurator
document it was drawn from, and nothing else. The server cannot see the element's attributes: a
site with `layout="form"` asks for `…/configurator?layout=form`, or the page moves when the app
draws. A press made before the wasm is there is kept and
told after `start`.

## Drawing

Answer with `.Some(html)` to draw, `.None` to leave the page alone. Nodes are matched by `data-key`
or `id`, else by tag, type and name: give a key to siblings that come and go. Focus, scroll, typed
text and an open `<details>` stay. A field takes a new value when you draw another one than before;
A select takes the drawn
option, and a checkbox the drawn tick, at every draw. With `data-follow` a field takes the drawn value whenever it is not focused (a number you may refuse);
to clear a field, change its `data-key`. Mark the element to focus when the focused one goes with
`data-home`.

## Paying (the one seam for providers)

A wallet sheet must open inside the shopper's press, so the path is synchronous: once the app is
loaded, a `press` is answered and its effects carried out before the click handler returns. Answer
it with `Effect.Pay { adapter, data }`; the host calls `config.adapters[adapter](data, tell, box)`
right then. `box` is the element in the app's root with `data-pay-box="<data.box>"`, or null: a
provider draws its button or card field there, and the host never touches what is inside, nor
moves it. `tell(result)` arrives as a `pay` message (`name`, `result`), as often as needed. A
question (`result` with an `ask` number) is answered with another `Effect.Pay`, `data.do` being
`answer`; the adapter settles the provider's promise with it. An adapter makes no decisions. Load
the app before the button is shown (`api.ready()`), or the first press comes too late.

The same adapters (`/pay-<provider>.js`, one function `inline`) serve the drawer, `<shop-express>`
and the hosted checkout, where `pay.js` posts what they tell and the server answers
(`src/checkout/wallet.blood`, `src/checkout/inline.blood`).

| `data.do` | answered by |
|---|---|
| `load` | `ready` |
| `express` | `ready` (`available`), then `opened`, `quote`, `authorise`, `ended` |
| `card` | `ready` (`own`: it has its own button) |
| `check` | `checked` (`error`) |
| `submit`, `confirm` | `ended` (`status`, `error`) |
| `answer` | nothing: it settles the `quote` or `authorise` with the same `ask` |
| `remove` | nothing |

Any of them may be told `failed` (`do`). A closed sheet is `ended` with `closed`.

## Limits

`host.js` is at most 5,600 bytes brotli, minified.

## Where a visitor came from

`cart.js` and `configure.js` send the `utm_` tags of the page's address with a cart made on that
page view. They keep them in the browser, for 30 days from the visit that named them (`tags_at`; a
later discount link does not renew them, new tags replace the kept set), only once the page says the
visitor agreed. A `?discount=` code is kept either way, 30 days from its own link: the visitor
followed a link to get it.

The page says it with two attributes, on `<shop-cart>`, on a `<shop-configurator>` or, for both
apps, on any other element of the document (`<html>`, the script tag). They may be there with the
page or be put there later by the site's consent banner.

- `keep-tags`: with no value, an empty one or `true`, the visitor agreed. Any other value
  (`keep-tags="no"`) is not a yes: kept tags and `tags_at` are deleted, and the tags of this address
  go with no new cart. The discount code and its date stay. A later yes keeps this address's tags
  again. Where several elements say it, a value that is not a yes wins.
- Removing `keep-tags` says nothing: what was said last stands. To take consent back, set
  `keep-tags="no"`.
- `ask-tags`: the site asks. Until a yes, this address's tags are neither kept nor sent; what an
  earlier yes left is still sent. Without `ask-tags` and without a `keep-tags`, `cart.js` sends the
  tags of this page view and does not keep them; `configure.js` sends and keeps them.

To take consent back from a script, `setAttribute("keep-tags", "no")`: the signal the checkout package takes too.

## Who is signed in

A storefront's own sign-in page tells the ready parts through `window.shop.cart` of `/cart.js`, never
by writing storage itself:

- An address with `?cart=<id>`: that basket is shown for this visit to who signed in and may open
  it; the kept one stays. Signed out, the sign-in comes first and leads back to the address (the
  tag's `signin` gets `return_url`).
- `use(reply)`: `{id, token}`, or the `{cart: {id}, token}` of `carts.create` and `orders.reorder`.
- `signed_in(reply)`: the whole reply of `POST /v1/auth/sessions`, or the token. Takes over
  `reply.cart`, reads the basket and every `<shop-configurator>` again; resolves when the basket is read.
- `signed_out()`: forgets the token, the basket and everything else kept of the person, before it
  returns. A session that ended by itself, and a sign-out in another tab, do the same.
- `customer()`: the kept token or null.
- `refresh()`: after `POST /v1/me/company/select` or an approval by staff.

A signed-in customer's own order needs no order token: `<bloodshop-order order="ord_…">` (or the path
`/orders/<id>`) and `<shop-configurator order="…">` read it with the kept session, so an account page can
link to it. An order token, where given, is used too.

`<shop-configurator>` watches `variant`, `quantity` and `token`: another value draws that variant's
form, counts that many or reads the order with that token, and keeps what was entered that it still asks.

`shop:signin` is fired on the element when a shopper presses "Sign in" or a session has ended.

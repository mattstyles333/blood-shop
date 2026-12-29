# The `cart` package

What a cart and a checkout show, as pure Blood: no clock, file or socket (`caps: []`), so the same
code runs in the server and in WebAssembly. It depends on `engine` only and never on `src/`.
`caps: []` refuses a clock, file or socket wired inside, and a push hook (`tools/pure.sh`) refuses
a `needs` that would ask the caller for one.

## What to import

| Name | What it is |
|---|---|
| `cart.types.*` | the wire shapes: `Cart`, `Line`, `Order`, `Quote`, `Company`, `Brand`, `Country`, `PaymentMethod`, `Need`, `Problem` and their parts. Field names are the wire names (`r#region`, `r#type` in code) |
| `engine.Next`, `engine.configure.*` | what has to happen next; configurator steps |
| `cart.html` | `el`, `attr`, `flag`, `text`, `join`, `none`, `document`, `script_src`, `css_variables`, `font_faces` (the brand's `@font-face`), `safe_url`, `safe_link` (also `mailto:`, `tel:`; what `href` uses), `Html.render` |
| `cart.words` | `Lang` (`Lang.of(locale)`), `Key`, `word`, `filled`, `filled_html` |
| `cart.view` | the parts and pages; `price` is the pattern of a part |
| `cart.address` | `country`, `countries`, `check`, `postcode_ok`: the address form of each country, for server and page |

A package that imports them lists `Dep { name: "cart", source: .Path { path: "../cart" } }`; code
inside `packages/cart` (parts, state, the address table) needs nothing. Money arrives written
(`Money.display`): show it, do not format it again. An amount that is `null` is one the caller may
not see or nobody knows; never show it as 0.

An enum value that this build of the code does not know makes the whole decode fail: the server is
newer than the page. Treat it as "reload the page, once".

## The pages

`cart.view` draws whole pages; each returns the HTML of one document. They take a `Site` (shop
name, brand, addresses of the stylesheet, script, basket and checkout, and the fields every form
sends) and one view struct.

With `brand.dark`, `<shop-cart theme="light|dark">` and `<shop-configurator theme="light|dark">` fix
the scheme; without the attribute they follow the visitor.

| Function | Draws |
|---|---|
| `basket_page`, `drawer` | the basket in every state; the drawer is a `popover` with its button |
| `contact_page`, `code_page`, `signin_link_page` | email, the emailed code, the sign-in link |
| `order_sign_in_page` | signing in from an order opened by its mail, to order it on account |
| `address_page`, `delivery_page`, `pay_page` | the three checkout steps after the email |
| `order_page` | every state of an order, its open `needs` and the shopper's own parcel |
| `quote_page` | a quote |

`cart.view.stylesheet()` is the one CSS file. `bloodshop parts <folder>` writes it with every page
in its states, in three languages.

## The hosted checkout

A policy or logo address that begins with `/` is a page of the storefront. `GET /v1/store` answers it
as the shop entered it; the hosted pages put the storefront's address (and a policy's `page_base`)
before it.

A storefront with no checkout of its own sends the shopper to the `url` of `carts.checkout_link`:
`/checkout/<storefront>` on the server (`PUBLIC_URL`), which draws these pages and works without
script. `settings.checkout.own` true keeps the storefront's `/checkout` page instead.
`return_url` is a page under the storefront's `urls`; while no live payment can be taken
(`PAYMENTS_MODE` is not `live`), one on `http://localhost`, `127.0.0.1` or `[::1]`, on any port, too.
The thank-you page, the order page and the end of a payment without an order lead back to it, else to
the storefront's address, else nowhere.
`settings.order_page` `own` sends a shopper who has paid, or whose payment is being checked, from the
hosted order page to `<storefront url>/orders/{id}#token=…`; paying again stays on the hosted page.

Every order mail's link holds the order token, for a guest and a signed-in customer alike: with
`own` it is `<storefront url>/orders/{id}#token=…`, and without it the hosted order page,
`order?open={id}#token=…`. The token stays
after `#`, so no server log holds it; `checkout.js` posts it, the server checks it and sets the
visit's cookie. It needs `PUBLIC_URL`. The page shows tracking, returns and a request form, refunds,
invoices as PDF and what is still needed. Mail previews keep the storefront's link.

A shop that runs on something else needs one page: [examples/other-shop](../examples/other-shop).

### Buy links

`/checkout/<storefront>/buy?lines=SKU:2,OTHER&discount=SAVE10` shows what will be bought and one
"Go to checkout" button: for mails, posts, agents and the no-script `href` of a `data-shop-add`
button. `variant=var_…:3` names a variant by ID; `country` and `locale` choose prices and words. At
most 20 lines. A GET writes nothing. The press makes a cart of its own, so a basket the visitor
already had stays as it was. It opens the hosted checkout, also on a storefront with
`settings.checkout.own`: that shop holds no token for the new cart. A product that needs choosing, and a gift card, get a link to their
page. Where prices are hidden the visitor signs in on the same page.

## Forms and hooks

Every action is a `<form method="post">` that works without JavaScript. `data-op` names the
operation it stands for and input names are the API's fields; a server builds the request body from
them. Nested fields are dotted (`answers.rx.pd`, `tracking.tracking_number`). Extra names the API
does not have (`discount_codes` from the add-code form is one code to add to those on the cart):

| Name | Means |
|---|---|
| `do` | `country` (draw that country's form), `code` (email a sign-in code), `resend` |
| `step` | the step a "Change" button goes back to |
| `remove_code` | the typed code to drop from `discount_codes` |
| `address_id` | a saved address; empty for a new one |

A file answer is posted as `multipart/form-data`: create the file, then call `orders.answer`.

The browser code finds things by these, which stay stable:

| Hook | On |
|---|---|
| `form[data-op]` | every action |
| `data-line`, `id="line-<id>"` | a cart or order line |
| `data-amount="subtotal\|discount\|delivery\|total\|…"` | an amount that may change |
| `data-part="credit\|payment\|…"` | a part that is redrawn or filled |
| `data-widget` | where the provider's payment widget goes |
| `data-wallet="apple_pay\|…"` | a wallet button |
| `data-step` | a − or + button |
| `data-live` | the page's one polite live region: write changed amounts here |
| `data-errors` | the error list; focus it after a refused send |
| `data-max-bytes` | a file input, when the step has an upload limit: refuse a larger file before sending |
| `data-basket` | the button that opens the drawer |
| `data-gallery` | a part on the page of parts |

## How a part is written

Copy `packages/cart/view/price.blood` and its test.

1. A part is one pure function: `name(lang, state) -> cart.html.Html`. Its argument is a type that
   holds exactly what it draws, one variant per state that looks different, not a whole `Cart`.
2. All markup goes through `cart.html`. Nothing else makes `Html`, so no text can become markup.
   There are no inline scripts and no `style` attributes; the classes are those of
   `checkout.css`.
3. All text comes from `cart.words`. A text with a link inside it uses `filled_html`.
4. `name_states(lang)` returns every state with a name, for the page that shows all parts.
5. `name_tests.blood` compares each state with the reference markup, written by hand.

A new or changed text: edit `packages/cart/words/text.tsv`, run `blood run tools.words.main`, commit
both. `step.pay` becomes `Key.StepPay`. The push hook refuses a stale `words.blood`.

## How a type is changed

The types are the contract (sections 2, 7, 15, 18, 19): change that first.

1. Edit the type in `packages/cart/types`, with a doc comment on anything its name does not say.
   An `Option` field gets `= .None` and a `Vec` `= []`.
2. For a new type, add `@derive impl kit.Shape for cart.types.X;` to `src/kit/cart_shapes.blood`,
   which gives it its OpenAPI shape. An example for a field is put on the server's field that
   holds the type (`@engine.ShapeAttr(example: …)`), as `cart` cannot name `kit`.
3. Add the field or variant to its sample in `packages/cart/types/wire_<file>_tests.blood`.
4. Run `tools/generate.sh` and commit `sdk/`.

## The cart's state

`cart.state.step(state, event) -> (state, effects)` is the whole behaviour of a cart in the page
(contract section 17, One frame). Whoever runs it sends what it is told to and feeds back what
happens. Start with `State.new(nonce, cart_id, reloaded)` and a `Tick`, which reads the cart. The `nonce`
is new on every page load (at least 16 random characters): it starts every `Idempotency-Key`.
`reloaded` is `No`, or what the last `Reload` carried.

| Event | When |
|---|---|
| `Tick(ms)` | before any other event, and every second while something waits |
| `Online(bool)` | the connection came or went |
| `Refresh` | the page was shown, or another tab changed the cart |
| `SwitchCart(id?)` | sign-in, company change or sign-out gave another cart |
| `Add(NewLine)` | "add to basket" |
| `SetQuantity {line, quantity}` | the stepper; 0 asks before removing |
| `TypedQuantity {line, text}` | a typed quantity field was left |
| `Remove(line)` | "remove" |
| `Change(Field)` | email, phone, names, addresses, delivery, codes, credit, market, currency, locale, PO, note, consent |
| `Pay(PayPress)` | "pay", with the amounts on screen |
| `CancelPay` | taken back before the checkout was sent |
| `Sheet(open)` | a wallet sheet opened or closed |
| `PaymentEnded` | the widget closed or its page came back, also as a new page load; not needed when `action.kind` is `none` or `poll` |
| `Reopen(order)` | "Change" on an unpaid order, or a payment given up |
| `Reply {ticket, reply}` | a `Send` came back, did not (`Unreached`), or cannot be read (`Unreadable`) |

| Effect | What to do |
|---|---|
| `Send(Request)` | make the request with its `Idempotency-Key`; answer with its `ticket` |
| `Say(Notice)` | announce it; `State.notices` keeps it at its place |
| `SaveCart {cart, token}` | keep the cart's id and token |
| `ForgetCart` | drop them |
| `ForgetSession` | drop the `Customer-Token` |
| `Pay(OrderReply)` | keep the order token; open what `payment.action` says |
| `ShowOrder {order, token}` | the order is paid, or can no longer be changed: show it; `token`, when set, opens it |
| `Reload(why)` | keep `why`, load the page once more and pass it as `reloaded` |
| `ShowHosted` | a reload did not help: link to the hosted cart. When a cart could not be read as it was made, no id is kept and the link opens an empty basket |
| `Readable` | what could not be read reads now: forget `why` |

A request that gets no answer is `Unreached`, whatever the reason: the machine repeats it with the
same key and body.

A `Request.op` is the operation of the same name (`Read` is `carts.get`, `Create` `carts.create`,
`AddLines` `carts.add_lines`, `SetLine` `carts.update_line`, `RemoveLine` `carts.remove_line`,
`Update` `carts.update`, `Checkout` `carts.checkout`, `Reopen` `carts.reopen`). With
`include_pricing` set the request carries `include=pricing`; wherever it is set, send
`include=drawer` too. Every write sends `version` as given;
`PATCH` and `DELETE` send the key too. `Update` sends one field; with `codes` set they are
`discount_codes`, and `RemoveCode` without `codes` is `link_code: null`. `Checkout` sends
`press.shown_total` as `expected_total` and `press.shown_due`, always set, as `expected_due`:
the amount to pay that was on screen (the total when no credit is used).

`Create` carries only lines. The runner adds what the page knows: market, locale, the link code and
attribution. A repeat of one key must send the same body, so it takes them once, when the key is
first sent.

### Paying

`State.paying` other than `Idle` refuses edits. In `Confirming` show "confirming" and no way to
pay: the machine reads at 1, 2, 4, 8, 15 and 30 s. It gives `ShowOrder` as soon as the order is
paid or placed (with `ForgetCart`), and after 60 s in any case, keeping the basket. Switching to
another cart or signing out while an order is being paid gives `ShowOrder` first.

A press on "pay" stands for what was on screen: a checkout is sent only when the server's cart is
that, with the changes made before the press saved in it. While the total or due is `Checking`,
pass the last sum shown: that is the one on the button, and the press stays `Sent` until the
server has answered. Other sums end it (`total_changed`); other lines or fields, a refusal, a
change given up, or two minutes without the checkout being sent end it too (`ask_again`). The
shopper looks and presses again. A wallet sheet brings its own contact, addresses, delivery and
total, so of the sums only the server judges its own.

"Other lines" includes the same line answered otherwise: everything a line holds is compared but
amounts and what is not on screen (`as_seen` in `pay.blood` lists each with why). Case is ignored
in codes, emails and postcodes, ASCII only.

An order that comes back `cancelled` (expired, or ended by "Change" elsewhere, and given again
for the same key) answers no press: nothing is shown or forgotten, the key is dropped, the cart
is read and the shopper is asked to press again.

A checkout that answers with an order at another total or amount to pay than the button said
(another tab ordered, at another price or credit) opens no payment: `total_changed`, and the
cart read again shows that order as `open_order`, with its own sums, to pay or to change.

A `reopen` that answers `paid` does not say which order: the cart is read and its `placed` is
shown. A completed cart that names no order is treated the same. Until it names one,
`order_lookup` stands at `Place::Placed` and the cart is kept; a press reads it again. A cart that
shows an unpaid `open_order` ends the look. A wallet press whose reopen answers `paid` ends with
`order_lookup` at `Place::Pay`, so its sheet closes.

A checkout without a reply is repeated only within two minutes of the press. Then the cart is
read: a placed order is shown, anything else ends the press (`check_orders` if the read fails
too, or the connection goes). A new press on the unchanged cart sends the same key, so a request that did arrive makes one
order. Each attempt is its own: a late reply to one given up shows its order and never starts
payment, and a read that finds an unpaid order says `check_orders`. A clock set back by more than 5 seconds ends the press. A press that cannot go on always
says why: `gone` at `Place::Cart` when the basket is no longer there. A page loaded again after an
unreadable reply to a checkout or reopen says `check_orders`.

`check_orders` at `Place::Placed` says an order may have been made that this page cannot show: the
cart was switched, or the request given up, with a checkout out. Say to look at their orders.

While an express order is open on the cart, offer only "Change" (`Reopen`). Offer no "pay" while
`State.reopen_wanted` is set.

### A cart that became an order

A `completed` cart carries `placed {order_id, number, order_token}`. With an `open_order` as well,
`open_order` wins: the order still waits for payment. A tab that was paying it, or
knew its unpaid order, gives `ShowOrder` with the token, then `ForgetCart`. Any other tab forgets
the cart and says `order_placed` at `Place::Placed`: draw the text `placed.see` as a link to
`Notice.order`, and open nothing. That notice stays until sign-out. A server that sends no `placed`
gets `ShowOrder` only when the tab knows the order's id.

### Waiting and refusals

After a sign-in refusal or a refused read nothing is sent until a press, a `Refresh` or
`SwitchCart`. A write refused for sign-in is then sent again first, with the same key and body, because
a copy of it may already have been applied. Send `Refresh` whenever another tab changed the cart or the page is shown again,
also while a request is out.

### The server's HTML

A reply may carry the drawer's HTML. Put it in the page only when `state.server` now has that
reply's cart id and version, and apply `shown` again after replacing it. A field being typed in
keeps the id it had when typing began, so its event names the row the shopper meant.

### What to draw

`cart.state.shown(state)` gives every amount as `Is(minor units)`, `None` (the server gives none) or
`Checking`. Never draw a number for `Checking`. At rest the amounts are the server's. After a
`SwitchCart` to the same cart or a sign-in refusal every amount is `Checking` until a read. While
something waits they come from `Cart.pricing` through the engine, for quantities, removals,
delivery choice, credit and code removal; anything else, facts 15 minutes old, a code that has
started or ended since, or a refused version is `Checking`. Lines being added are in `adding`, with
`pending_line(seq)` as the id to press on. A row's `aliases` are ids it had before: a focused row
that carries one is that row, and presses with it still work. `saved(state)` is true when the
server has everything.

A press on a row redrawn from `shown` uses `ShownLine.id`. A press by the id of an add that went
into a line the shopper already had stands for the add's units only: a number replaces those and
keeps the rest, "remove" takes only those. So the result does not depend on when the answer came.

## The drop-in drawer

`GET /v1/cart_drawer` answers the empty drawer, the row of a line being added, the words only the
browser can say and the stylesheet; every cart reply asked with `include=drawer` carries the drawer's
HTML (the carts domain calls `cart.view.drawer` with `cart.view.drop_in_site`). `sdk/src/cart/`
puts that HTML in a shadow root and paints the machine's `screen` over it.

The hooks `cart.js` relies on, beside those above: `data-part` (`head`, `body`, `foot`), `data-count`,
`data-empty`, `data-line`, `data-adding` with `data-title` and `data-qty`, `data-amount`, `data-step`,
`data-checkout`, `form[data-op]` and the slot `express`. Renaming one breaks the drawer.

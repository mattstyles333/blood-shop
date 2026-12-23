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

| Function | Draws |
|---|---|
| `basket_page`, `drawer` | the basket in every state; the drawer is a `popover` with its button |
| `contact_page`, `code_page`, `signin_link_page` | email, the emailed code, the sign-in link |
| `address_page`, `delivery_page`, `pay_page` | the three checkout steps after the email |
| `order_page` | every state of an order, its open `needs` and the shopper's own parcel |
| `quote_page` | a quote |

`cart.view.stylesheet()` is the one CSS file. `bloodshop parts <folder>` writes it with every page
in its states, in three languages.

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

A new or changed text: edit `packages/cart/words/text.tsv`, run `node tools/words.mjs`, commit
both. `step.pay` becomes `Key.StepPay`. The push hook refuses a stale `words.blood`.

## How a type is changed

The types are the contract (sections 2, 7, 15, 18, 19): change that first.

1. Edit the type in `packages/cart/types`, with a doc comment on anything its name does not say.
   An `Option` field gets `= .None` and a `Vec` `= []`.
2. For a new type, add `@derive impl kit.Shape for cart.types.X;` to `src/kit/cart_shapes.blood`,
   which gives it its OpenAPI shape. An example for a field is put on the server's field that
   holds the type (`@kit.Shape(example: …)`), as `cart` cannot name `kit`.
3. Add the field or variant to its sample in `packages/cart/types/wire_<file>_tests.blood`.
4. Run `tools/generate.sh` and commit `sdk/`.

`Need`, `Order`, `OrderReply` and `Reopened` have no `kit.Shape` yet: they need the one of
`engine.configure.ResolvedStep`, which the operation `products.configurator` brings.

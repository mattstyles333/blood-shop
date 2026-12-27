# Prescription forms: what a configurator document may say

A `form` step with `"preset":"optical_rx"` is a spectacle prescription.

## What opticians write

Axis `0` is taken as `180`, and stored and shown as `180`. ADD `0`, prism `0` and CYL `0` mean
none, like a blank.

```json
{"rx":{"right_sphere":-1,"right_cylinder":-0.5,"right_axis":0,"right_add":0,"left_sphere":-1}}
```

is checked as a right axis of `180` and no ADD, and stored so by a caller that stores
`normalize_answers`. A prism `0` with a base is refused on purpose: dropping the base in silence
could lose what somebody meant.

## Asking for ADD and prism only when they apply

`add` and `prism` are each `true` (default), `false` or a condition on earlier steps. `false` leaves
the fields out of the form (`prism` takes the base with it).

```json
{"id":"rx","kind":"form","label":"Prescription","preset":"optical_rx",
 "add":{"is":["use","varifocal"]},"prism":false}
```

While the condition does not hold, `Configuration.hidden_fields` names the fields
(`"rx.right_add"`, `"rx.left_add"`): do not show them. Keep what was typed in the answers; it is not
checked or priced, and counts again when the condition holds. While the condition waits for an
answer to be sent later, nothing is hidden, and a field the product requires leaves the price
waiting for staff.
What reads such a field waits with it: a later step whose `when` reads it is not shown yet (an answer
to it is refused as `not_applicable`), and a line with no `line_total` has no final price lines.

Read `hidden_fields` before a field's `required`: a hidden field is not asked, whatever that says.

## Your own words on the preset's fields

The preset's labels and hints are the platform's. `field_words` puts the shop's own in their place,
in the shop's language, by field ID:

```json
{"id":"rx","kind":"form","label":"Prescription","preset":"optical_rx",
 "field_words":{"pd":{"help":"Not on your prescription? We'll help you measure it."},
                "right_sphere":{"label":"Right sphere (SPH)"}}}
```

Only the fields this step's own settings make can be named (`add`, `prism`, `second_prism` and `pd`
change which); another ID is refused and the refusal lists them. An empty `help` takes the preset's
hint away, an empty `label` is refused (200 bytes at most, a `help` 2000). Without `preset` the
words stand on the fields themselves. A translation of `steps.<step>.fields.<id>.label` or `help`
still wins in its language, and turns `stale` when these words change; a language without one shows
the shop's words, as it does a shop's own fields.

## What an order keeps

A cart keeps everything typed. An order is placed with `counted_answers`, which drops hidden fields,
steps that are not asked and a side not in the job.

## Two prisms for one eye

`"second_prism":true` adds `right_prism_2` with `right_base_2`, and the same for the left, asked
when `prism` is. Of an eye's two prisms one is in or out and one is up or down; two on one axis are
refused (`same_axis`).

```json
{"id":"rx","kind":"form","label":"Prescription","preset":"optical_rx","second_prism":true}
```

A second prism without a first is refused. A product limit on `right_prism` does not cap
`right_prism_2`: limit both.

## A PD asked for after ordering

The preset's `pd` field has a `help` that says what a PD is, in millimetres, and that it is not
always on the prescription, in English, French and German. A translation of
`steps.<step>.fields.pd.help` replaces it. A translation is only for another language than the shop's
own.

```json
{"id":"rx","kind":"form","label":"Prescription","preset":"optical_rx",
 "pd":"optional","pd_blank":"confirm"}
```

A blank PD leaves the line priced and buyable, and `Configuration.confirm_pd` names the form
(`["rx"]`) so the order can ask for it. A product that requires the PD still requires it.

The same holds when the form is typed after ordering, from a photo too: the values are kept and the
need stays open, `missing: ["pd"]`, until the PD is given. A form whose need is already answered or
waived is not replaced by one without a PD (422, "Give the PD.").

## Other products for one prescription

`products.alternatives` (`POST /v1/products/{handle}/alternatives`, publishable key) takes the body
of `products.configure` and answers up to `limit` product cards (default 3, at most 12) that can be
bought with the prescription in `answers`. Use it when a product refuses the values. Reads only;
what was typed is neither stored, logged nor cached.

- **The prescription** is what the `optical_rx` forms, and forms with a field of one side or a
  `sphere`, of the typed product were given: numbers and choices. Without a sphere, cylinder or add
  the list is empty.
- **Matching** is by eye (`side`, else a `right_`/`left_` prefix) and the rest of the field ID,
  whatever the step is called. A field with another ID is another value: a shop that writes its own
  forms must give the same quantity the same ID on every configurator, or nothing is offered. A
  value with no field rules a product out; only a PD, and zeros other than a sphere, may be left.
- **Deciding** is `engine.configure.takes`: the from-price search with the shopper's values written
  in. Some set of choices must ask for every value and be complete, valid and `priced`. No power is
  made up, so a form that requires one the shopper did not give rules the product out.
- **Candidates** are the storefront's other active products with a configurator and a variant in
  stock, on backorder or made as ordered; first those sharing a collection, then the same kind, then
  the nearest listed price.

## Options in an exchange

`returns.approve` with `replace_with` (and a shopper's request for another variant, when it is
agreed) keeps what was chosen for the line coming back. A replacement sent without `answers`, whose
product uses the same configurator as that line, gets all of its answers: public, private, files and
those given after ordering. What the shop has already received is not asked for again; what was
still owed stays owed. `answers: {}` sends none. An answer the new product does not take is refused
at `replace_with[i].answers.<step>`. A product
with another configurator is refused at `replace_with[i].answers` when it is sent without `answers`
and the returned line had options: nothing is carried between configurators. When several returned lines fit and their answers differ, the
call is refused at `replace_with[i].like_line`: name the line meant there. A quantity above what
comes back gives the extra units the same options. The return says what was kept in
`replace_with[].kept`, private values left out.

`price` says how the exchange is priced. `paid` (the default): of the same product the buyer pays
what they paid plus the difference at today's price, so the same frame and options in another colour
at the same price changes nothing. `today`: today's price, with nothing off.

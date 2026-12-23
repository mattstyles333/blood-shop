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

```json
{"id":"rx","kind":"form","label":"Prescription","preset":"optical_rx",
 "pd":"optional","pd_blank":"confirm"}
```

A blank PD leaves the line priced and buyable, and `Configuration.confirm_pd` names the form
(`["rx"]`) so the order can ask for it. A product that requires the PD still requires it.

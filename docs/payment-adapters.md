# Payment adapters

A payment provider's script meets a page through one module the shop server serves,
`<server>/pay-<provider>.js` (`stripe`, `revolut`, `test`). It exports one function:

```ts
inline(data: object, tell: (told: object) => void, box: HTMLElement): void
```

`data` is a message to the adapter, `tell` is how it answers, `box` is an element of the page's
own tree (not a shadow root: providers' fields do not work there). An adapter only copies fields
between these messages and the provider's script. These messages are a contract: the server's
checkout, `cart.js` and the React checkout all use them.

## Messages to the adapter (`do`)

| `do` | With | Does |
| --- | --- | --- |
| `load` | `box`, `script`, `public_key`, `options.locale` | Loads the provider's script. Answers `ready` or `failed`. |
| `card` | `box`, provider fields below | Draws card fields into `box` before any order exists. Answers `ready`; `own: true` means the fields have their own Pay button. |
| `pay_button` | `box`, fields below | Draws the provider's own button for one way of paying (`revolut`: Revolut Pay). Answers `ready` with `own: true`. |
| `check` | `box` | Checks what was typed. Answers `checked`, with `error` if it cannot be paid with. It may answer later: wait for it. |
| `submit` | `box`, `confirm` | Confirms the order's payment with what is typed. Ends with `ended`. |
| `confirm` | `box`, `secret` | The provider's window for a payment that waits for one more step (`stripe`). |
| `express` | `box`, fields below | Draws wallet buttons. Answers `ready`; no `available` means none were drawn. |
| `answer` | `box`, `ask`, the answer | Answers a `quote` or `authorise` with the same `ask`. |
| `remove` | `box` | Takes away what was drawn. |

`card` by provider:

- `stripe`: `elements` `{mode: "payment", amount, currency, paymentMethodTypes: ["card"]}`, `element: {}`.
  With `payment_setup[].capture` `later`, `elements` also has `captureMethod: "manual"`, here and in
  `express`: Stripe refuses fields drawn for another capture than the intent has.
- `revolut`: `public_key`, `mode` (`prod` or `sandbox`), `locale`, `email`, optional `billing`
  `{countryCode, postcode, city, streetLine1}`. With `token` it draws the card field instead of
  the embedded checkout: see "A card field under our Pay button".
- `test`: nothing.

`pay_button` (`revolut`): `public_key`, `mode`, `locale`, `amount`, `currency`. It asks
`authorise` when pressed, and is answered with `token` (the order's `payment.action.token`).

`express` by provider:

- `stripe`: `elements` `{mode, amount, currency, paymentMethodTypes: ["card", "link"]}`,
  `element` `{buttonHeight, paymentMethods}`, `sheet` (required fields and `shippingRates`).
- `revolut`: `wallets` (`apple_pay`, `google_pay`), `locale`, `amount`, `currency`,
  `options` `[{id, label, amount}]`.
- `test`: `wallets` `[{code, label}]`.

`submit.confirm` is `{clientSecret, confirmParams: {return_url}}` for `stripe` and
`{payment, outcome}` for `test`. `revolut` draws its own button, so its payment is an `answer`
with `token`.

## A card field under our Pay button

Where `payment_setup[].card_form` is `field` (`test`; `revolut` with `REVOLUT_CARD_FORM=field`),
the card inputs are the provider's and the button is ours.

1. Once nothing but payment is missing: `payment_sessions.create` answers `id`, `token`,
   `amount`, `mode`, `state`. It places no order. `state` `paid` (no `token`) means the money is
   already taken: draw nothing and go to `carts.checkout` with `payment_session: id`.
2. `card` with `token` and `mode` (and `locale`, `public_key` for `revolut`). Answers `ready`
   without `own`. Send `form: "field"` too: the adapter then draws nothing without a token. When the sum changes, ask for the session again: a new `token` means `remove`
   and `card` again.
3. The press: `check`, then `carts.checkout` with `payment_method: "card"` and
   `payment_session: id`. `price_changed` means a new session and the card typed again.
   A checkout without `payment_session` (another way to pay, another tab) closes the field's
   provider order first, so the basket is never payable twice. `payment_in_progress` from it, or
   from `payment_sessions.create`, means the card's money may be taken: do not offer to pay; say it
   is being confirmed, ask `payment_sessions.create` again until `state` is `paid`, and check out
   with that `id`. A token instead means nothing was taken.
4. Only when the order answers `payment.action.kind` `submit`: `submit`. Nothing is taken before.
   - `revolut`: `confirm` `{token, name, email, billing}`, `token` being `payment.action.token`
     and `billing` `{countryCode, postcode, city, streetLine1}`; Revolut requires `name`. With a
     billing postcode, send `billed: true` in `card`: the field then asks for none. Without one,
     leave `billing` out and the field asks. `failed` means the field was drawn for another order: draw it again with this
     token.
   - `test`: `confirm` `{payment, outcome}`, `payment` being `payment.action.token`.
5. `ended` `invalid` (`revolut`): the field refused the card after `submit`; nothing was taken. Say
   so by the field, and `submit` the same `confirm` again at the next press. Revolut's field answers
   `validate` and a refused `submit` only by `onValidation`, some milliseconds later (`[]`: nothing
   wrong), and speaks there while the shopper types; `check` waits for that answer, and takes the
   last word if none comes in 4 seconds. A bank's check may take minutes, so a page puts no timeout
   on `submit` that would pay again: it reads the order meanwhile.
6. `ended` `declined` leaves the order's payment waiting: keep the field and `submit` the same
   `confirm` again. Do not call `carts.checkout` for an order that exists. `orders.pay` is only for
   starting over (a payment that ended, or a page opened later): it closes the open payment and
   answers a new `token`, so the field is drawn again and the card typed again.

Revolut Pay is a way of its own (`payment_method: "revolut_pay"`): `pay_button`, no session.

Amounts are the server's minor units. Stripe takes some currencies in other units: a page
converts those exactly or does not offer Stripe's fields; it never rounds.

## Messages from the adapter (`is`)

Every message carries `is` and the `box` name it was sent for.

| `is` | With | Means |
| --- | --- | --- |
| `ready` | `own`, `available` | Done loading or drawing. A page gives it 5 seconds. |
| `opened` | | A wallet sheet opened. Not every provider says so. |
| `checked` | `error` | The answer to `check`. |
| `quote` | `ask`, `address`, `name`, `rate` | A sheet wants the total for this part of an address or this delivery. |
| `authorise` | `ask`, `wallet`, `billing`, `shipping`, `rate` | The shopper authorised: make the order, then `answer`. A card widget with its own button asks this too. |
| `ended` | `status`, `error`, `closed` | The provider is done. |
| `failed` | `do`, `message` | What `do` asked could not be done. |

The answer to `quote` is the provider's `update` (and `reply` for `stripe` and `test`), or
nothing to keep the last total. The answer to `authorise` is `confirm` (`stripe`, `test`) or
`token` (`revolut`); `placed: true` when nothing is left to pay; `failed` or `reply.reason`
when the order was refused.

`ended` is what the provider says, not what was paid: the page reads the order.

## Holding money and taking it later

`PUT /v1/admin/payment_providers/{stripe or revolut}` with only `capture: "later"` (and
`capture_when_sent`) needs no keys and leaves them as they are. Payments already begun stay as they
were made.

| | Stripe | Revolut |
| --- | --- | --- |
| Made with | `capture_method=manual`; on Stripe's page `payment_intent_data[capture_method]` | `capture_mode: manual` |
| The hold ends | the charge's `capture_before` | `capture_deadline` |
| It does not say when | 7 days are counted | 7 days are counted |
| Taken | `POST /v1/payment_intents/{id}/capture` | `POST /api/orders/{id}/capture` |
| Given back | cancel of the intent | cancel of the order |

- **One capture for a hold.** What a smaller capture leaves goes back to the shopper at once, as
  both providers document, and the order still owes it. So a parcel marked sent captures nothing
  until the last one, which captures all that is owed. The `test` provider takes parts. Stripe's
  multicapture is a priced extra and is not used.
- **An order is confirmed only by a hold of its whole sum** in its currency. Any other is let go
  when the order's time to pay is over.
- **A lost answer** to a capture is asked again every minute with the same key, one ask of a payment
  at a time. Stripe's intent is read before a failure is believed; Revolut answers a repeat of the
  same sum with the order as it is.
- **A hold changed at the provider,** taken, let go or run out, is read there on its webhook, after a
  refused capture or release, when it should end, and once an hour. A capture made there is written
  once with its sum. A hold that is gone sets `hold_gone` on staff's order and sends
  `payment.hold_ended`; from then the order cannot be sent. While a capture of ours waits for its answer, that
  answer writes the money.
- **Revolut names no captured sum,** so a capture made there counts as the whole order. Its
  dashboard takes only the whole; do not take a part with other software.
- A hold past its end whose provider does not answer counts as gone after a day.
- `PAYMENTS_MODE=off` sends no capture; it waits, and so does one made at the provider meanwhile. A release is still sent.

## What has been run

Holding, capturing and releasing at Stripe and Revolut is **untried at both**: it was written from
their public documents and run against `examples/payment-stand-in` only. Before a shop uses it, try
in each sandbox a whole and a smaller capture, a release, a hold that ends by itself, and a wallet.


The React checkout (`packages/checkout`) has been run against the `test` provider only. Its
Stripe and Revolut messages follow the server's pages but are untried: that needs an account. It
does not yet use `payment_sessions` or `pay_button`.

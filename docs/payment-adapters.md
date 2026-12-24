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
| `check` | `box` | Checks what was typed. Answers `checked`, with `error` if it cannot be paid with. |
| `submit` | `box`, `confirm` | Confirms the order's payment with what is typed. Ends with `ended`. |
| `confirm` | `box`, `secret` | The provider's window for a payment that waits for one more step (`stripe`). |
| `express` | `box`, fields below | Draws wallet buttons. Answers `ready`; no `available` means none were drawn. |
| `answer` | `box`, `ask`, the answer | Answers a `quote` or `authorise` with the same `ask`. |
| `remove` | `box` | Takes away what was drawn. |

`card` by provider:

- `stripe`: `elements` `{mode: "payment", amount, currency, paymentMethodTypes: ["card"]}`, `element: {}`.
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
4. Only when the order answers `payment.action.kind` `submit`: `submit`. Nothing is taken before.
   - `revolut`: `confirm` `{token, name, email, billing}`, `token` being `payment.action.token`
     and `billing` `{countryCode, postcode, city, streetLine1}`; Revolut requires `name` and
     `billing`. `failed` means the field was drawn for another order: draw it again with this
     token.
   - `test`: `confirm` `{payment, outcome}`, `payment` being `payment.action.token`.
5. `ended` `declined` leaves the order's payment waiting: keep the field and `submit` the same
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

## What has been run

The React checkout (`packages/checkout`) has been run against the `test` provider only. Its
Stripe and Revolut messages follow the server's pages but are untried: that needs an account. It
does not yet use `payment_sessions` or `pay_button`.

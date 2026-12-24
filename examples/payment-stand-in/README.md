# A stand-in for Revolut and Stripe

`node server.mjs` answers the Merchant API requests this server makes, on port 8282, with invented
data. To point a server at it, start it with `PAYMENTS_MODE=sandbox`,
`REVOLUT_SECRET_KEY=sk_standin`, `REVOLUT_PUBLIC_KEY=pk_standin` (only for wallets and card
fields) and `REVOLUT_API_BASE=http://127.0.0.1:8282`; `POST /_/pay/<order id>
{"outcome":"paid"}` then stands for the shopper paying. **It proves our side only:** it was written
from the same documentation as the adapter, so it cannot show what Revolut really does, and it has
nothing for the browser: Revolut's script, its buttons, sheets and card fields need a sandbox
account, and Apple Pay a live one and a real phone.

It answers Stripe's paths (`/v1/…`) too: `PAYMENTS_MODE=sandbox`,
`STRIPE_SECRET_KEY=sk_test_standin`, `STRIPE_PUBLISHABLE_KEY=pk_test_standin` (only for wallets
and card fields), `STRIPE_API_BASE=http://127.0.0.1:8282` and no Revolut key, which would come
first.

An order made to be captured later is held by `/_/pay` and then takes one capture, as both
providers document. `POST /_/fault {"capture":"lost"}` takes the next one and drops the reply;
`{"capture":"refused"}` refuses it. `{"outcome":"paid","hold_s":60}` ends the hold in a minute.

`stripe.js` stands in for Stripe.js in a page that uses `sdk/src/pay/stripe.ts`: the wallet's
sheet, the card field and the extra step are plain buttons.

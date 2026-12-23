# A stand-in for Revolut

`node server.mjs` answers the Merchant API requests this server makes, on port 8282, with invented
data. To point a server at it, start it with `PAYMENTS_MODE=sandbox`,
`REVOLUT_SECRET_KEY=sk_standin`, `REVOLUT_PUBLIC_KEY=pk_standin` (only for wallets and card
fields) and `REVOLUT_API_BASE=http://127.0.0.1:8282`; `POST /_/pay/<order id>
{"outcome":"paid"}` then stands for the shopper paying. **It proves our side only:** it was written
from the same documentation as the adapter, so it cannot show what Revolut really does, and it has
nothing for the browser: Revolut's script, its buttons, sheets and card fields need a sandbox
account, and Apple Pay a live one and a real phone.

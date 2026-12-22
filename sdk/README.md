# @bloodshop/sdk

Typed client of a bloodshop server. No runtime dependencies; browsers, Workers and Node 20+.
`npm install` builds `dist/`; a bundler can also take `src/` as it is.

```ts
import { createShop, ShopProblem, webStorage } from "@bloodshop/sdk";

const shop = createShop({ url: "https://shop.example.com", key: "pk_…", storage: webStorage(localStorage) });
const store = await shop.store.get();

try {
  await shop.settings.put({ name: "" });
} catch (error) {
  if (error instanceof ShopProblem && error.code === "invalid_input") console.log(error.fields, error.fix);
  else throw error;
}
```

- Methods are the operation IDs: `shop.<group>.<name>(...path, body?, query?, options?)`.
- `money` is `{ amount, currency, display }`: minor units, and the text to show.
- A field that may be empty is `null`, never missing. Times are RFC 3339 UTC.
- Writes by POST carry an `Idempotency-Key`, kept across the SDK's retries. To repeat a failed
  call yourself, pass `{ idempotencyKey: problem.idempotencyKey }`.
- Retried: a 503, and a lost connection where a repeat is safe. Nothing else.
- Cart, order, quote and customer tokens are kept in `storage` and sent where an operation takes
  them; `options.tokens` overrides one call.

`src/generated/` and `openapi.json` are written by `tools/generate.sh`; do not edit them.

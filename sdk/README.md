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
- A list's filters: `{ filter: { colour: ["red", "blue"] } }`.
- Retried too: `idempotency_in_flight`, with the same key and after `Retry-After`.
- `session_ended` forgets the stored customer token and throws; the call is not repeated.

## Tokens

Cart, order, quote and customer tokens are kept in `storage` and sent where an operation takes
them; `options.tokens` overrides one call. A browser has one visitor, so memory is the default
there (use `webStorage(localStorage)` to survive a reload).

A server or Worker serves many visitors, so there nothing is kept by default, and a call that needs
a token it does not have throws. Make one client per request, never one per module:

```ts
import { cookieStorage, createShop, ShopProblem } from "@bloodshop/sdk";

export default {
  async fetch(request: Request, env: { SHOP_URL: string; SHOP_KEY: string }) {
    const storage = cookieStorage(request); // HttpOnly, Secure, SameSite=Lax
    const shop = createShop({ url: env.SHOP_URL, key: env.SHOP_KEY, storage });
    let response: Response;
    try {
      response = Response.json(await shop.store.get());
    } catch (error) {
      if (!(error instanceof ShopProblem)) throw error;
      response = Response.json({ code: error.code }, { status: error.status || 502 });
    }
    // Also after an error: `session_ended` has to clear the visitor's cookie.
    for (const cookie of storage.setCookies()) response.headers.append("Set-Cookie", cookie);
    return response;
  },
};
```

One token of each kind is kept, the latest. A signed-in customer can open any of their orders
whatever is stored; to open an older guest order, pass the token from its email:
`shop.orders.get(id, { tokens: { order } })`.

`src/generated/` and `openapi.json` are written by `tools/generate.sh`; do not edit them.

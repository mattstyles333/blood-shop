# Writing a domain

A domain is a folder under `src/` and one line in `src/app/wiring.blood`. `src/store/` is the
example to copy.

| File | Holds |
|---|---|
| `api.blood` | the service (paths, parameters, doc comments) and the request and response types |
| `sql.blood` | every query |
| `logic.blood` | rules: values in, values out |
| `layer.blood` | the service's implementation, and `mount` |

Each folder is its own Blood namespace, but type names become component names in
`/openapi.json`, so **type names must be unique across the whole server** (the server refuses to
start if two different types share a name).

## A complete domain: notes

`src/note/api.blood`:

```blood
namespace note

@derive(http.Api, kit.Docs)
@http.Api(prefix: "/v1", description: "Notes")
pub service Notes {
    /// Notes, by ID.
    /// - `limit`: page size, 1 to 100, default 20.
    /// - `cursor`: `page.next_cursor` of the page before.
    @http.get(path: "/admin/notes")
    fn notes_list(limit: Option<u64>, cursor: Option<str>) -> kit.List<Note> fails { http.Answered }

    /// Writes a note.
    @http.post(path: "/admin/notes")
    fn notes_create(input: NoteInput) -> Note fails { http.Answered }
}

@derive(sql.Row, std.Json, kit.Shape)
pub struct Note {
    pub id: str,
    pub text: str,
}

@derive(std.Json, kit.Shape)
pub struct NoteInput {
    @engine.ShapeAttr(example: "Call back on Monday")
    pub text: str,
}
```

`src/note/sql.blood`:

```blood
namespace note

pub fn notes_after(store: str, after: str, limit: u64) -> Vec<Note> needs { sql.Db } fails { sql.Error } {
    let take = limit.to_i64()
    sql"select id, text from note where store_id = $store and id > $after order by id limit $take".query_as<Note>()?
}

pub fn insert_note(store: str, text: str) -> Note needs { sql.Db } fails { sql.Error } {
    sql"insert into note (store_id, text) values ($store, $text) returning id, text".query_one<Note>()?
}
```

`src/note/layer.blood`:

```blood
namespace note

priv fn answer(mut at: http.At<Notes.Http.Routes>) -> http.Response needs { sql.Db, sql.pg.Pg, kit.Ctx, std.sys.Stdio } {
    provide { Notes.Live } { Notes.Http.handle(mut at) }
}

pub fn mount(mut w: kit.Walk) needs { sql.Db, sql.pg.Pg, kit.Ctx, std.sys.Stdio } {
    let (table, _) = http.internal.layout_mount<Notes.Http.Routes>(w.base, 0u8)
    kit.serve<Notes.Http.Routes>(mut w, move table, { () -> http.ApiContract => Notes.Http.contract() }, { () -> Vec<kit.OpDoc> => Notes.docs() }, []) { mut at =>
        answer(mut at)
    }
}

pub layer Notes.Live: Notes needs { sql.Db, sql.pg.Pg, kit.Ctx, std.sys.Stdio } {
    fn notes_list(limit: Option<u64>, cursor: Option<str>) -> kit.List<Note> fails { http.Answered } {
        let store = kit.need_scope("read")?
        let size = kit.page_limit(limit)
        let after = kit.cursor_key(cursor)?
        try {
            let rows = notes_after(store, after, size + 1u64)?
            kit.page(move rows, size, |n: Note| n.id.clone())
        } catch {
            e => fail kit.db_error(e),
        }
    }

    fn notes_create(input: NoteInput) -> Note fails { http.Answered } {
        let store = kit.need_scope("write")?
        if input.text.len() == 0u64 {
            fail kit.invalid([kit.field_error("text", "required", "Write something.")])
        }
        try {
            let made = insert_note(store, input.text)?
            kit.emit("note.created", "note", made.id, kit.empty_object())?
            kit.Ctx.made(made.id)
            made
        } catch {
            e => fail kit.db_error(e),
        }
    }
}
```

`src/app/wiring.blood`, one line appended at the end of `domains` (git merges two appends by keeping both):

```blood
    note.mount(mut w)
```

The table needs a `store_id` column, and its constraints names.

## What the server does for you

- Every operation runs on a worker thread. You cannot forget it.
- Every method but GET runs in one transaction, committed only when the answer is below 400. Never
  begin, commit or roll back in such a handler. A GET runs without one: it must not write. Both
  change for an operation named in `own_tx`. The one exception is `products.list`, which remembers
  the facet counts of an unfiltered list (`catalog_counts`). That is safe: one statement, a cache
  that any server can make again, written under the number read before counting, and replaced only
  by a newer number. `products.list` also counts a storefront search that found nothing (`search_miss`, one upsert), for the report.
- A statement, a lock wait and an idle transaction are each cut off (`STATEMENT_TIMEOUT_MS` 10000,
  `LOCK_TIMEOUT_MS` 3000, `IDLE_TX_TIMEOUT_MS` 30000) and answer 503. `migrate` has no limit.
- A constraint in a refusal is this request's own: each worker has its own connections.
- A JSON field the request type does not have is refused (422 `unknown_field`, with its path).
- **What is read can be saved.** A reply field that only the server writes (an ID, a date, a count,
  warnings) is marked `@engine.ShapeAttr(read_only: true)`; a `PUT` ignores it, changed or not, where its
  body type has no field of that name. It looks at the replies of the `PUT` and of the `GET` on the
  same path. Mark it on the type; write nothing in the handler. A changed value is ignored and the reply shows
  what holds and `Ignored-Fields` names each field passed over (dotted paths), except where it names the record (a `handle`, `code` or `key` that differs from the
  path): that is refused, since a `PUT` renames nothing.
- **A refusal teaches**, made in one place from the shapes and routes (`src/kit/teach.blood`,
  `query.blood`, `path.blood`); write nothing per operation. An unknown field names the closest one
  and what the object takes; a wrong kind or word says what is expected; a missing field gives its
  kind and example; up to 20 faults come at once. An unknown query parameter is refused (`locale`,
  `utm_*` and `_` pass everywhere). A wrong path or method names the operation that is there, or
  the one that shares its words, and else `/llms.txt`; a publishable key is told of no staff path. No
  message repeats a value the caller sent. A
  field a product leaves to another operation says which (`src/kit/teach_elsewhere.blood`; the
  server does not start when a row of that table is out of date), and a wrong rule shows a whole
  one. Work happens only for a request already refused. The
  first round of `tools/hostile` checks these promises for every operation of the spec.
- Errors are `application/problem+json` with `code` and `request_id`; `X-Request-Id` is on every
  answer.
- `/openapi.json` comes from the service and its types. The operation ID is the function name
  with the first `_` turned into `.` (`notes_list` is `notes.list`). The first doc line is the
  summary; a line ``- `name`: text`` describes that parameter.
- A request example is made of the `@engine.ShapeAttr(example: …)` of its fields, and must be a body the
  server takes. Of two fields where one is wanted, give only one an example and name the other in
  its text. `tools/generate.sh` refuses an example that does not fit its type, or is empty.
  `PK=… SK=… blood run tools.hostile.main -- <base URL> --examples` sends them all and lists what is
  refused; only a record the store does not have should be left.
- A body over 1 MiB (or the operation's `max_body:`) answers 413.
- A JSON number too large for 64-bit floating point (`1e400`) is refused anywhere in a body
  (`src/kit/number.blood`).
- A moment a client sends goes through `kit.moment_fault` (`src/kit/moment.blood`): RFC 3339 with
  seconds and an offset, years 1900 to 9999, no leap second. Never `::timestamptz` a client's text
  that has not passed it. `tools/hostile … --deep` puts odd values into every field of the
  staff writes and reads the shop after each; give a new write and a new public page a line in
  `tools/hostile/seeds.blood`.
- A NUL (U+0000), which Postgres cannot store, is refused before your code runs
  (`src/kit/nul.blood`): 404 in a path, 422 with the field's path in a query, form or JSON body.
  Do not check for it in what a request says. Text you decode a second time (a cursor) is still
  yours to check, and so are a multipart route's names and values: none exists yet, so nothing
  reads them. `PK=… SK=… blood run tools.hostile.main -- <base URL>` sends one to every field of every
  operation; run it on a throwaway database after adding routes.

## Tests

Rules go in `logic.blood` (values in, values out). Write new tests only for price and tax sums,
beside them in `logic_tests.blood`; the tests that exist stay and run once, on the joined release.
`blood test` reruns only what a change reaches. A test that touches a database, network or clock is
never cached.

## Checks

`blood check .` and `blood lint .` check types, ownership, effects and style. `bandage .` and
`bandage lint .` run beside them for dead code, bugs, architecture, duplication and lint;
`bandage.toml` holds the entries, generated-file ignores, architecture boundaries and rule tuning.
Before deleting a definition check `bandage trace --cut <symbol> .`; preview safe lint fixes with
`bandage lint --fix --dry-run .`.

`src/note/logic.blood` and `src/note/logic_tests.blood`:

```blood
namespace note

pub fn note_faults(input: NoteInput) -> Vec<engine.ProblemField> {
    let faults: Vec<engine.ProblemField> = []
    if input.text.len() == 0u64 { faults.push(kit.field_error("text", "required", "Write something.")) }
    faults
}
```

```blood
namespace note

test "an empty note is refused on its field" {
    assert note_faults(NoteInput { text: "" })[0u64].path == "text"
    assert note_faults(NoteInput { text: "Hi" }).len() == 0u64
}
```

## Callers

The server has checked the key before a handler runs: every operation needs one (401
`invalid_key`), and a path under `/v1/admin` needs a secret key (403 `forbidden`). The only
exceptions are the paths in `kit.keyless` (`src/kit/access.blood`). The store comes from the key
alone. A handler never reads it, or a token, from the request.

| Call | Gives | Fails |
|---|---|---|
| `kit.need_store()` | the store every query filters by | 401 |
| `kit.need_scope("read"\|"write"\|"private")` | the store | 403 |
| `kit.need_customer()` | customer ID | 401 `sign_in_required` |
| `kit.signed_in()` | `Option<kit.SignedIn>`: proof of a signed-in customer (`who.id()`), for what a cart or order token must not do, such as spending credit | |
| `kit.need_company(kit.Role.Buyer)` | `kit.Membership { company_id, role }` | 401, 403 |
| `kit.need_open(kit.Holder.Order, holder_id, customer_id, company_id)` | nothing: THE check for carts, orders, quotes, payments and files | 404, 401, 403 |
| `kit.open_to(..)`, the same arguments | the same as a `bool` | |
| `kit.need_holder(kit.Holder.Cart, row.id)` | nothing, where only the holder token may pass. Read the row first: a raw path value (`/v1/carts/abc`) must give 404, not 500 | 404, 401, 403 |
| `kit.holds(kit.Holder.Order, id)` | `bool` | |
| `kit.holder_token(kit.Holder.Cart, id)` | the token to return, the same every time | |
| `kit.need_market(market_parameter, cart_market_id)` | `kit.Market` of this storefront | 422, 409 |
| `kit.need_currency(currency_parameter, cart_currency)` | the currency, `str`, never another than the one named; not for a cart | 422, 409 |
| `kit.need_cart_currency(currency_parameter, cart.currency)` | `kit.CartCurrency { code, open }` | 422 |
| `kit.adopt_storefront(body_storefront, row_storefront_id)` | nothing: a secret key takes that storefront | 422 |
| `kit.need_locale(body_locale, cart_locale)` | the language of a resource that keeps its own | |
| `kit.need_storefront()` | `kit.Storefront` | 401 |
| `kit.Ctx.storefront()` | `Option<kit.Storefront>`; none without a key | |
| `kit.Ctx.locale()` | the request's language, always one | |
| `kit.Ctx.currency()` | `Option<str>`: none until `need_market` or `need_currency` | |
| `kit.Ctx.caller()` | `kit.Caller`: `store_id, request_id, kind, scopes, customer_id, session_id, company, storefront, now` | |
| `kit.Ctx.market()` | the market `need_market` chose | |
| `kit.Ctx.client()` | `str`: whose request it is, for limits (below); may be empty | |
| `kit.within(name, who, limit, seconds)` | `bool`: false once `who` did `name` `limit` times in the window; true for an empty `who` | |
| `kit.adopt_store(id)` | keyless operations only: the store of the row they found, and its time zone for `kit.Ctx.zone()` | 404 |

- **A missing row is `fail kit.not_found()`**, so that a wrong token and an unknown ID read the
  same.
- **Who may see a resource is `kit.need_open`, never a comparison of your own.** `customer_id`,
  `session_id` and `store_id` of the caller are `Option<str>`, and none equals none: a guest
  compared with a guest's order would match. Read the row, then pass its columns:

  ```text
  select id, customer_id, company_id, .. from orders where store_id = $store and number = $number
  kit.need_open(kit.Holder.Order, .Some(row.id), row.customer_id, row.company_id)?
  ```

  The holder ID is the cart, order or quote the row is or belongs to: a payment passes its
  order's. Any role of the company passes; ask `need_company(role)` too before a change.
- `kit.Ctx.held()` and `kit.Ctx.token_secret()` are for `src/kit` only; a push hook refuses the second
  anywhere else.
- **Holder calls take the row's ID only** (`cart_..`, `ord_..`, `quo_..`). A handler that accepts
  a number or a handle reads the row first. Anything else is answered `internal` and logged.
- Every admin write leaves one row of `audit_entry` in its own transaction, without the handler
  doing anything. A call inside a caller's transaction (`Txn.Inside`) leaves none of its own. A
  handler that commits before it has done what was asked calls `kit.Ctx.hold_audit(true)` there, and
  `false` where it does it. A handler whose path does not name the thing changed says which with `kit.Ctx.made(id)`.
- On `/v1/admin` the server checks one rule before the handler (`kit.admin_scope`, for secret keys
  and staff sessions alike): `read` to GET or HEAD, `write` for every other method, `manage` to
  change a resource in `kit.MANAGED`. **A new admin resource is added to `MANAGED` or `WRITTEN` in
  `src/kit/access.blood`, or the server does not start.** `private` is yours: `kit.need_scope("private")`.
- `kit.Ctx.caller().now` is the request's one "now"; bind it as `${now}::timestamptz`.
- `company` is the company the session acts for (`customer_session.company_id`), with the member's
  `role`: none when acting for oneself, and as soon as the membership or the approval ends. A cart
  keeps its own company; its prices, tax and terms follow that, not the session. A secret key does
  not stand in for a customer or a holder token.
- A `Customer-Token` that is not live (unknown, expired, signed out, customer disabled) is 401
  `session_ended` on every operation, never a guest; only paths under `/v1/auth/` ignore it.
- Whoever creates sessions makes the token with `kit.new_token("cust")` and stores
  `decode(${kit.hash(token)}, 'hex')` in `customer_session.token_hash`.

Storefront routes answer any origin (`Access-Control-Allow-Origin: *`, `X-Request-Id` and `Retry-After` exposed) and
a preflight needs no key. The server's own 503 under overload carries the origin header too. Admin routes send no CORS headers. The server logs one line per request:
ID, method, operation, status, time and store, never a path, header or body.

### Limits per person or client

`kit.Ctx.client()` is the address our own proxy names (an IPv6 one as its /64, only with
`BEHIND_PROXY=1`; `unknown`, one shared client, when the proxy names no readable address). With a secret key it is instead the `Shopper-Address` the shop's server sends, and
empty without one. With a publishable key that header is ignored. Never log or store it.

```blood
if !kit.within("auth.login", kit.Ctx.client(), 10u64, 600u64) {
    fail kit.refuse("rate_limited", "Too many attempts. Try again later.")
}
```

Every call counts. The window is fixed and opens with the first call. Counts are in one server's
memory (two servers count apart); at most 8192 are kept, and the oldest is forgotten for a new one.
`who` is a person or a client, never a store. A handler run again after a deadlock counts once.

A limit counts per server: a restart empties it, and someone with many addresses (a /48 is 65536
of them) can push counts out. So a limit that guards the guessing of codes is also kept in the
database.

## Storefront, language, currency

- **Storefront:** the publishable key's own, `main` for a secret key. A disabled one refuses its
  keys with 403 `storefront_disabled`; a secret key still reads.
  `kit.Storefront { id, code, name, kind: Retail|Trade|Both, active, urls, locales, default_market_id }`.
- **Language:** `?locale=`, else `Accept-Language`, matched against the storefront's `locales`, else
  its first, else `store.locale`. Storefront replies carry `Content-Language` and `Vary` by
  themselves. A cart or order keeps its own: pass it to `need_locale`.
- **Market:** `need_market` offers only the storefront's markets. A cart's own market comes back even
  when it has been switched off or taken off, with `open` false: show the cart with the blocker
  `market_closed` and refuse its checkout.
- **Asking again:** `need_market` keeps the currency already chosen when asked again for the same
  market. `adopt_storefront` forgets the market and currency chosen so far when it moves to another
  storefront, so call it first.
- **Currency:** the asked one if the market offers it, else the market's own. A cart keeps its own:
  `need_cart_currency` gives it even when the market no longer offers it, with `open` false: show the
  cart with the blocker `currency_closed` and refuse its checkout. It changes only when the shopper
  chooses.
- **Carts:** `need_open` and `need_holder` open no cart of another storefront to a publishable key
  (404). A cart of a company opens only to a member acting for that company: with its token alone,
  `holds` is false and `need_open` and `need_holder` answer 401 `sign_in_required`. So pass the
  cart's `company_id`, always.
- **Orders and quotes** open with any storefront's key, to read. A `POST` named in `OWN_STOREFRONT`
  (pay, cancel, accept, decline) needs a key of the row's
  own storefront: `need_open` and `need_holder` answer 403 `forbidden` naming it. `open_to` and
  `holds` do not, so an operation that changes something uses `need_open`. Every `POST` under
  those two paths is named in `src/kit/access.blood`, in `OWN_STOREFRONT` or `ANY_STOREFRONT`; the
  server does not start, and `tools/generate.sh` fails, while one is in neither.
- **A secret key** belongs to no storefront and starts on `main`. `need_open` moves it to the row's.
  Where a body names one, or an admin operation reads a row without `need_open`, call
  `adopt_storefront` before `need_market`.
- **`need_open` decides who may see the resource, not who may see prices.** That is the market's
  `price_access` and the caller's session.
- **Caches:** a reply to a request with a session or a holder token, or in a market that gates
  prices, carries `Cache-Control: private, no-store` by itself.

A storefront read:

```blood
    let store = kit.need_store()?
    let front = kit.need_storefront()?
    let market = kit.need_market(market, .None)?      // the `market` parameter
    let currency = kit.need_currency(currency, .None)? // the `currency` parameter
    let locale = kit.Ctx.locale()
    // Only what this storefront sells:
    //   and (p.all_storefronts or exists (select 1 from product_storefront ps
    //        where ps.store_id = p.store_id and ps.product_id = p.id and ps.storefront_id = ${front.id}))
```

A cart write (the row is read by store first, with the columns named here):

```blood
    let store = kit.need_store()?
    let found = try { read_cart(store, id)? } catch { e => fail kit.db_error(e) }
    let .Some(cart) = found else { fail kit.not_found() }
    kit.need_open(kit.Holder.Cart, .Some(cart.id.clone()), cart.customer_id.clone(), cart.company_id.clone())?
    // A repeat is answered from what the first call did, before anything can refuse it.
    if kit.replay() == .None {
        // A closed market or currency does not refuse a change: it is the way out of one.
        let market = kit.need_market(input.market, .Some(cart.market_id.clone()))?
        let money = kit.need_cart_currency(input.currency, cart.currency.clone())?
        // The shopper moved to ANOTHER market, which does not have the cart's currency. A client that
        // sends the current market again, with a note, has not moved.
        let currency: str = if !money.open && market.id != cart.market_id { kit.need_currency(.Some(market.currency), .None)? } else { money.code.clone() }
        let locale = kit.need_locale(input.locale, .Some(cart.locale.clone()))
        save(store, cart.id, market.id, currency, locale)?
    }
    kit.Ctx.made(cart.id)
```

Only checkout refuses a closed one, again after `need_open` and `replay`:

```blood
    let market = kit.need_market(.None, .Some(cart.market_id.clone()))?
    if !market.open { fail kit.refuse("conflict", "The cart's market has closed: choose another.") }
    let money = kit.need_cart_currency(.None, cart.currency.clone())?
    if !money.open { fail kit.refuse("conflict", "The cart's currency is no longer offered: choose another.") }
```

A secret key that names the storefront in the body:

```blood
    let store = kit.need_scope("write")?
    kit.adopt_storefront(input.storefront, .None)?
    let front = kit.need_storefront()?
    let market = kit.need_market(input.market, .None)?
```

A company cart: `need_open` above already asks for a member acting for the cart's company. A change
asks for the role as well, and a new cart takes the session's company:

```blood
    if cart.company_id is .Some(_) { let _ = kit.need_company(kit.Role.Buyer)? }
    // carts.create:
    let company: Option<str> = match kit.Ctx.caller().company {
        .Some(member) => .Some(member.company_id.clone()),
        .None => .None,
    }
```

An admin write (the storefront is in the path or body, never taken from the request):

```blood
    let store = kit.need_scope("write")?
    let changed = try {
        sql"update storefront set name = ${input.name} where store_id = $store and code = $code".exec()?
    } catch {
        e => fail kit.db_error(e),
    }
    if changed == 0i64 { fail kit.not_found() }
```

## Operations that own their transactions

Name a function in `own_tx` (the last list given to `kit.serve`) when the server must not wrap it:
it calls somebody outside between two commits (checkout, `orders.pay`, cancel, refunds), or it is a
GET that writes (`files` admin reads, `GET /v1/admin/events`). The server does not start if the
service has no such function. The handler uses `kit.tx`:

```blood
    let (table, _) = http.internal.layout_mount<Orders.Http.Routes>(w.base, 0u8)
    kit.serve<Orders.Http.Routes>(mut w, move table, { () -> http.ApiContract => Orders.Http.contract() }, { () -> Vec<kit.OpDoc> => Orders.docs() }, ["orders_pay"]) { mut at =>
        answer(mut at)
    }
```

```blood
/// First transaction: the row and, with it, the key. No provider has been called yet.
priv fn start_refund(tx: u64, store: str, payment: str, amount: i64, key: str) -> Result<str, http.Answered> needs { sql.Db, sql.pg.Pg, kit.Ctx, std.sys.Stdio } {
    provide { sql.InTx(tx) } {
        try {
            // Lock the order, then the payment, and check the amount still left, here.
            let id = sql"insert into refund (store_id, payment_id, order_id, amount, idempotency_key)
                select store_id, id, order_id, ${amount}, ${key} from payment where store_id = ${store} and id = ${payment}
                returning id".scalar<str>()?
            kit.Ctx.made(id)
            .Ok(id)
        } catch {
            e => .Err(kit.db_error(e)),
        }
    }
}

/// The lease: one caller at a time. 1 when this request may call the provider. The lease is longer
/// than the call's deadline.
priv fn lease_refund(tx: u64, store: str, id: str) -> Result<i64, http.Answered> needs { sql.Db, sql.pg.Pg, kit.Ctx, std.sys.Stdio } {
    provide { sql.InTx(tx) } {
        try {
            .Ok(sql"update refund set leased_until = now() + interval '60 seconds'
                where store_id = ${store} and id = ${id} and status = 'pending'
                    and (leased_until is null or leased_until < now())".exec()?)
        } catch {
            e => .Err(kit.db_error(e)),
        }
    }
}

// In the layer, after the access checks:
    let key = kit.need_key()?
    let id: str = match kit.replay() {
        .Some(made) => made.clone(),
        .None => kit.tx { tx => start_refund(tx, store, payment, amount, key) }?,
    }
    // The kit's key guards our own rows, never the provider; the domain that calls a provider owns
    // the rule for sending again. Only the holder of the lease calls it.
    let leased = kit.tx { tx => lease_refund(tx, store, id) }?
    if leased == 1i64 {
        // Call the domain's one provider function here (no transaction is open): it looks up
        // before it sends again, and records the result only while this lease is still its own.
    }
    read_refund(store, id)?
```

A process that dies between the two keeps the first commit, so there must be a way to resume or
expire `pending`. Outside `kit.tx`, each statement of an `own_tx` handler commits on its own.

## Retries

After a deadlock or serialisation failure the server rolls back and runs the whole handler again
with the same request, up to 3 times; `kit.tx` does the same for its own body. Only the last failure
answers 503. So a wrapped handler, and every `kit.tx` body, **must not do anything that a rollback
does not undo**: no outside calls, mail, files or counters in memory. Such work goes between two
`kit.tx` calls. Every `sql.Error` must reach `kit.db_error`, or there is no retry.

## Background jobs

Beside the request workers each server runs one thread for jobs that only use the database
(`events.Lane.Database`: numbering, expiry, purges) and one for jobs that call somebody
(`events.Lane.Calls`: payment reads, refunds, mail), so a slow provider holds up only other
calls. **A job is a lane, a name, how often, and a function that claims a batch, works on it and
returns how many rows it did.** It is one line in `run_jobs` (`src/events/jobs.blood`):

```blood
    every(mut s, Lane.Database, "send_reminders", 60u64, server, { => ready() }, { => try send_reminders() })
```

The function is called again while it returns more than 0, for at most 5 s, then the lane's other
jobs have their turn. An `Err` is logged with the job's name and tried at the next interval. A job
that emits events takes one transaction per row:

```blood
namespace events

@derive(sql.Row)
priv struct DueReminder {
    store_id: str,
    id: str,
    attempt: i64,
}

/// Does one reminder that is due. A row that fails waits and is tried again, five times in all.
pub fn send_reminders() -> u64 needs { sql.Db, sql.pg.Pg, std.sys.Stdio } fails { sql.Error } {
    // Claiming commits by itself: the attempt counts even if what follows kills the process.
    let due = sql"with due as materialized (
            select store_id, id from reminder where status = 'pending' and next_at <= now()
            order by next_at limit 1 for no key update skip locked)
        update reminder r set attempt = r.attempt + 1, next_at = now() + make_interval(mins => 5 * (r.attempt + 1))
        from due where r.store_id = due.store_id and r.id = due.id
        returning r.store_id, r.id, r.attempt::bigint as attempt".query_opt<DueReminder>()?
    let .Some(row) = due else { return 0u64 }
    if row.attempt > 5i64 {
        let _ = sql"update reminder set status = 'failed' where store_id = ${row.store_id} and id = ${row.id}".exec()?
        std.sys.Stdio.eprintln("{\"level\":\"error\",\"event\":\"reminder_failed\",\"id\":\"${row.id}\"}")
    } else if (try finish_reminder(row)) is .Err(e) {
        // Left pending with a later next_at; the next call takes the next row.
        std.sys.Stdio.eprintln("{\"level\":\"error\",\"event\":\"reminder\",\"id\":\"${row.id}\",\"error\":\"$e\"}")
    }
    1u64
}

priv fn finish_reminder(row: DueReminder) needs { sql.Db } fails { sql.Error } {
    let tx = sql.Db.begin(sql.TxMode.Immediate)?
    let done = false
    defer {
        if !done { let _ = (try sql.Db.rollback(tx)).ok() }
    }
    provide { sql.InTx(tx) } {
        let _ = sql"update reminder set status = 'sent' where store_id = ${row.store_id} and id = ${row.id}".exec()?
        provide { kit.Request(kit.Caller { store_id: .Some(row.store_id.clone()) }, kit.Held {}, "") } {
            kit.emit("reminder.sent", "reminder", row.id, kit.empty_object())?
        }
    }
    sql.Db.commit(tx)?
    done = true
}
```

The rules:

- **Two servers run every job.** Claim with `for no key update skip locked` (never `for update`,
  except to delete).
- **One row, one transaction.** A batch in one transaction is rolled back by its worst row, and
  that row is claimed again at every turn. Count the attempt, or move `next_at` on, before the work.
- **A call outside is claimed, made and recorded** in three steps with no transaction open during
  the call: a lease (`leased_until`) or a later `next_at` in a statement that commits, the call,
  then the result.
- **One outside call per claim.** The runner looks for SIGTERM between calls of your function, not
  inside it, and the server has 30 s to stop.
- **Never panic on a row.** A panic stops the server, and the row is there again at the next
  start. Mark it failed past the last attempt, log its ID, and return 1 so that the rest go on.
- A job has no caller: its query takes rows of every store, and everything after works by the
  `store_id` of the row. `kit.emit` needs the caller's store, hence the `provide` above.
- Outside calls only to hosts the egress proxy lists (`EGRESS_HOSTS`).

## Webhooks

`kit.emit` queues the deliveries in the statement that writes the event; a domain does nothing.
(`kit.emit_for` is the same where the store is at hand and no request is.)
It does so only on connections of a server with `WEBHOOKS_ENABLED=true` (they carry
`bloodshop.webhooks = on`), so a command line tool that writes queues none.

| Setting | Default | |
|---|---|---|
| `WEBHOOKS_ENABLED` | `false` | queue and send |
| `WEBHOOK_PROXY` | empty | for example `http://egress:3128`: sent as `$WEBHOOK_PROXY/<host><path>` |
| `WEBHOOKS_ALLOW_PRIVATE` | `false` | development only: `http`, any port and private addresses; no proxy |

Each server has four senders, each on its own thread and connections, and one send in flight per
endpoint, so a slow receiver holds up only its own queue (while at most three are slow at once on
a server). After an unanswered send the whole endpoint is left alone for 1, 5, 30, 120, then 720
minutes; a delivery counts an attempt when a sender takes it to send, also one given back unsent
at shutdown, and is `failed` after six. A delivery still waiting after three days is `failed` too
(within ten minutes if it was never sent; one being retried, at its next failure or within about
four days), so a dead endpoint's queue does not grow without limit.

Two events of an order that carry rules of their own:

- `order.cancelled`: once each time the order becomes `cancelled` (shopper, staff, expiry,
  `carts.reopen`), written with the cancel; a refund that fails later is `refund.failed`. Units
  taken off line by line are `order.lines_cancelled`, also the last ones: the order itself is not
  cancelled by that.
- `order.answered`: an answer given after ordering, or a question staff waived. `data` is
  `line_id` (`null` for the order's phone number), `field` (the step ID), `met` (nothing is asked
  there any more; `false` e.g. for a photo the shop still has to read) and `waived`. One event per
  step sent. A replaced answer is `order.answer_replaced` (`line_id`, `field`).

What a receiver is told:

- A delivery is a `POST` of `{"id","type","created_at","subject":{"type","id"},"data"}`. A 2xx
  answer within 10 s delivers; anything else, a redirect included, is retried.
- **At least once, in no order.** Drop an `id` you have already handled, and read the resource
  again rather than trust the order of arrival.
- A body has no `seq`: an event may not have its number yet when it is sent.
- **Check the signature** `Bloodshop-Signature: t=<unix seconds>,v1=<hex>`: the HMAC-SHA256 of
  `<t>.<raw body>`, the bytes as received and not re-encoded, keyed with the whole `whsec_…`
  string. Compare in constant time and refuse a `t` more than 5 minutes old.
- `PUT` with `rotate_secret: true` makes a new secret and returns it; what is queued is signed
  with the new one. Every such call makes another.
- A changed address applies to what is already queued.
- **Nothing is queued for an endpoint while it is disabled**, so what happens then is never sent;
  what was queued before waits, for three days at most, and is sent when it is enabled.
- Every `PUT`, an unchanged one too, ends the backoff: send one when a receiver is repaired.
- With `WEBHOOKS_ENABLED` turned off nothing is queued or sent; what was queued waits and is sent
  when it is on again, unless it is three days old by then. What happened in between is never
  queued.
- **To catch up**, keep the highest `seq` you have read from `GET /v1/admin/events` (not from
  webhooks) and page `?after=<that>`, dropping the `id`s already handled: the log has every
  event, whatever webhooks did.
- `GET /v1/admin/webhooks/{id}` shows `failing_since`, the last response code and how many wait,
  failed and, of those, `expired` by age. Finished deliveries are dropped after 30 days.
- `GET /v1/admin/webhooks/{id}/deliveries` lists what was queued, with tries and reply code;
  `POST …/deliveries/{event_id}/redeliver` queues one again, and `POST …/webhooks/{id}/test` sends
  a `webhook.test` event to that endpoint alone.
- `DELETE` removes the queue in batches. If it does not finish, send it again.

**Through the proxy** a host that is not in `EGRESS_HOSTS` is answered 403, and counts as a failed
send. The server cannot resolve outside names there, so the guards against reaching something
private are `EGRESS_HOSTS` and the proxy's certificate check; the server's own refusal covers
literal addresses and inside-looking names. Without a proxy the HTTP client refuses a private
address as it dials.

## Refusing

- `fail kit.refuse("not_found", "No note has this ID.")`
- `fail kit.invalid([kit.field_error("lines[0].qty", "invalid", "Use 1 or more.")])`
- A new code is one line in `kit.codes` (`src/kit/problem.blood`).
- A constraint you want reported against a field is one line in `kit.constraint_code`.

When a `try` block both refuses and queries, pass the refusal through:

```blood
} catch {
    http.Answered { answer } => fail http.Answered { answer },
    e => fail kit.db_error(e),
}
```

## Types

### Examples and the SDK

`/openapi.json` has one request and one response example per operation, composed from the
`example` of each field. So give every plain string field one, and any value that would otherwise
read as `1` or `false`. For a field that is not a string, write JSON text:

```blood
    @engine.ShapeAttr(example: "Call back on Monday")
    pub text: str,
    @engine.ShapeAttr(example: "[\"GB\"]")
    pub countries: Vec<str>,
    @engine.ShapeAttr(example: "1999")
    pub amount: i64,
```

A time is `format: "date-time"` on a `str`. A nullable field without an example shows `null`.
A type that is both read and sent, with defaults or `Option`s, is listed as `Name` (responses,
every field) and `NameInput` (requests).

After changing an operation or a type run `tools/generate.sh` and commit `sdk/`. The push hook
refuses stale files, a field with no example, and a new code missing from `kit.code_names`.
Which key and tokens an operation takes follows from its path (`src/app/security.blood`).

### Unions

A value that may take several shapes has a hand-written `Shape` on a transparent wrapper, and the
domain reads the value itself. The builders are `kit.union_schema`, `object_schema` (closed, every
key required; a `literal_schema` key makes a tagged variant), `tuple_schema`, `literal_schema` and
`plain_schema`; a `Map<str, T>` field needs nothing. Here the configurator's condition,
`{"is":["use","varifocal"]}`, `{"not":…}` and so on, which holds itself:

```blood
@derive(std.Json)
@std.Json(transparent)
pub struct Condition { pub value: std.json.Value }

impl kit.Shape for Condition {
    fn shape(mut seen: Vec<str>) -> kit.SchemaNode {
        if kit.schema_seen(mut seen, "engine.Condition") { return kit.union_ref("Condition") }
        let id = kit.plain_schema("{\"type\":\"string\"}")
        let list = kit.Shape.shape<Vec<Condition>>(mut seen)
        kit.union_schema("Condition", "When something applies.", "{\"is\":[\"use\",\"varifocal\"]}", [
            kit.object_schema([("is", kit.tuple_schema([id.clone(), id.clone()]))]),
            kit.object_schema([("all", list)]),
            kit.object_schema([("not", kit.Shape.shape<Condition>(mut seen))]),
        ])
    }
}
```

In TypeScript that is `{ is: [string, string] } | { all: Condition[] } | { not: Condition }`.
Exactly one branch must match a value, so give two branches of one JSON type as one. The
unknown-field check does not look inside a union: the domain refuses what it does not know.

### Refusals and filters

Two sentences in an operation's doc comment are read:

```blood
    /// Places the order.
    /// Refuses: credit_limit, cart_changed.
    @http.post(path: "/carts/{id}/checkout")
```

`Refuses:` lists the codes this operation can answer beyond the common ones (`bad_request`,
`invalid_key`, `unavailable`, …: see `common_codes` in `src/app/openapi.blood`). Each must be in
`kit.codes` and `kit.code_names`, or the push hook fails.

`Filters: attributes and options.` declares `filter[code]=a,b`. The operation reads it itself:

```blood
    @http.get(path: "/products")
    @http.request(req)
    fn products_list(req: http.Request, q: Option<str>) -> kit.List<Product> fails { http.Answered }
    // in the layer: for (code, values) in kit.filters(req)? { … }
```

`@derive(kit.Shape)` takes structs and enums without fields. A type may contain itself. Field names are the wire names. A
field with a default, or an `Option`, may be left out of a request. Field attributes:
`@engine.ShapeAttr(example: "uk", format: "email", minimum: 0, maximum: 100)`; they describe and do not
validate, so check the value in `logic`.
A field with `@std.Json(omit_empty: true)` also takes `@engine.ShapeAttr(omit_empty: true)`, or the document
says a response always has it. `tools/omitted.sh` refuses one mark without the other on push.

- Raw bytes in: `@http.raw_body(body)` with `body: [u8]`. A form: `@http.form(input)` with a type
  that derives `http.Query` as well. A file or HTML out: return `http.Response`.
- Money: `kit.money(1999, "GBP", locale)`, or `kit.money_of(engine_money, locale)`, with the shopper's
  language. The text is `engine.money_display`, from CLDR (`blood run tools.money.main -- <cldr-numbers-full/main> <version>` rewrites its data).
- Times: an admin reply or event is UTC, `to_jsonb(col) #>> '{}'`. A storefront reply carries the
  shop's own offset: `shop_time(col, ${zone})` in the query, with `let zone = kit.Ctx.zone()`. It
  gives `2026-07-01T15:04:00+01:00` and null for null.
- A `jsonb` column or free-form field: `kit.Json`; select `col::text`, bind `${value}::jsonb`.
- Lists: `kit.List<T>` with `kit.page_limit`, `kit.cursor_key` and `kit.page`, as above. Query
  `size + 1` rows ordered by the cursor's key.
- Tokens: `kit.new_token("sk")`, stored only as `kit.hash(token)`; signatures: `kit.hmac`.

## Prices

Only `price` (`src/price`) reads `price` and `config_price`. Call `kit.need_market`,
`kit.need_locale` and `kit.need_currency` first, then:

```blood
let ctx = price.context()?                       // this request: market, currency, company, time
// A cart or order: its own company's lists and its own currency, both required.
let ctx = price.cart_context(ctx, cart_company, kit.need_cart_currency(asked, cart.currency)?.code)
let found: Vec<kit.Price> = price.rows(ctx, wanted)          // [price.Wanted { variant_id, quantity }], one query
let cards: Vec<kit.Price> = price.products(ctx, product_ids) // each product's `from`, one query
let none: kit.Price = price.hidden(ctx)                      // what a caller who may not see prices gets
```

`need_market` already sets the market's own currency, so a missing `need_currency` is not noticed:
the caller's choice is then ignored. Call it in every operation that shows a price.

Answers come in the order asked. `ctx.sees` false (the market's `price_access`) gives `sign_in`
with no number from every call, and `engine.KeyPrice.Hidden` for every configurator key.

**Sort and filter a product list** by the same stored value `price.products` returns, through
`price.listed(ctx)`, a piece of SQL to stand after `from` or `join`. A product without a row is unpriced
(or `sign_in` when `ctx.sees` is false). It gives no amount to a caller who may not see prices, so
order and filters cannot leak one. Never read `price_from` itself.

Join it only to sort or filter a whole list (20,000 products: 70-100 ms here). For the prices of
products you already have, call `price.products`; in your own SQL restrict with
`product_id = any(array(...))`, which uses the index, not `in (select ...)`, which does not.

```sql
-- let listed = price.listed(ctx)
select p.id, f.status, f.amount from product p
left join $listed f on f.product_id = p.id
where p.store_id = $store and (f.amount >= $min or $min::bigint is null)
order by f.amount nulls last, p.id
```

**Writing a product** (variants, limits or configurator): `price.lock(store_id)` first in the
transaction, then write, then `price.changed(store_id, product_ids)`. The lock keeps two writers
from deadlocking on each other's marks. After publishing a configurator or changing a market's
currencies or rates: `price.settle(store_id)`.

**What a write does at once.** `changed`, `settle` and a price list `PUT` work out what they marked
for about 0.8 s inside the writing transaction, so a small write (one price set to "on request", a
price taken out of a list) never lists its old amount again: a product a small price write cannot
finish in that time (many different configurations) is unpriced in lists until the job reaches it. What is left, and every write that
touches more than 2,000 products (it marks the list or the store instead of each product), is done
by the `settle_prices` job afterwards. `price.waiting`, `GET /v1/admin/price_status` and the
`waiting` field of a `PUT` reply say how many products are still to do, at most.

**Until the job reaches a product,** lists, sort and filters show the `from` worked out before.
The product page, `configure` and the cart always work from the lists, so nobody is charged the old
price. Only a product or currency that never had a `from` is unpriced meanwhile. Two exceptions:

- A stored row gives no amount once a list it was worked out from no longer counts for that reader
  (archived, deleted, ended, not started, moved market, closed to them). It shows as `unpriced`.
- A company whose set of lists changes may see the public price in lists until it is worked out.

**The job** claims marked products (`price_stale.retry_at`, two minutes), works them out with no
transaction or lock open, and writes only those whose claim still stands: a price written meanwhile
marks the product again. Any number of servers may run it, and a killed one loses nothing. A
configurable product with more than 1,000 different calculations per currency, or one that cannot
be worked out, is listed in `GET /v1/admin/price_problems` and tried again ten minutes later, or at
once by `POST /v1/admin/price_problems/retry`.

**A product that ends the server.** A panic is not caught in Blood, so a product whose working out
panics would take the process with it. None is known. So that one could not loop: the job's claim
commits the attempt before the work (`price_stale.tries`, pauses of 2 then 10 minutes), products of
an attempt without a result are taken one at a time, and after three the product has no listed
price, is in `GET /v1/admin/price_problems`, and is left alone until it is marked again. A write
notes the product in hand in a sequence, which a rollback does not undo; the next write of the store
finds it, works nothing out itself and leaves that product to the job (`price_try`). The product page
works a waiting product's price out live, except for one in `price_try` and one that takes more than
10 calculations, which show the stored price. A product page, `configure` or a cart that reaches such
a product still ends the process for that request.

`price.key_price` takes a variant's price from `price.rows`; a product's `from` gives `.None`.

**Configurators:** `let prices: engine.PriceMap = price.configurator(ctx, configurator_id, mut doc)`
before `engine.configure`; it also writes the wanted currency into `doc`'s own prices. The
product's own price is `price.key_price(found)`, and the `attributes` of its facts are
`price_attributes(product.attributes, variant.attributes)` (SQL), which the stored `from` of a
configurable product also uses.

**`typical`:** a document may name number answers by field id (`{"right_add": "2.00"}`), used only
for the "from" price, where the search would otherwise fill the field with 0 or its minimum.

**No rate, no conversion:** an amount written in the market's currency is never shown in another
one without that currency's rate; it is left unpriced.

## Texts in other languages

Every text a shopper reads goes through one overlay (contract section 14). Read the rows in the
store's own language, then ask for their translations once:

```blood
pub fn text.overlay(store: str, kind: text.Kind, ids: Vec<str>, locale: str) -> text.Texts
    needs { sql.Db } fails { sql.Error }
pub fn text.overlay_paths(store: str, kind: text.Kind, ids: Vec<str>, locale: str, paths: Vec<str>)
    -> text.Texts needs { sql.Db } fails { sql.Error }
pub fn text.Texts.pick(t: text.Texts, id: str, path: str, own: str) -> str
pub fn text.Texts.pick_opt(t: text.Texts, id: str, path: str, own: Option<str>) -> Option<str>
```

```blood
    // `rows` came from the domain's own query; `locale` is the caller's.
    let ids: Vec<str> = []
    for row in rows { ids.push(row.id.clone()) }
    let texts = text.overlay(store, text.Kind.Product, ids, locale)?
    for row in rows {
        out.push(Card {
            id: row.id.clone(),
            title: texts.pick(row.id, "title", row.title),
            subtitle: texts.pick_opt(row.id, "subtitle", row.subtitle),
        })
    }
```

A list that does not show every text asks for the paths it shows, with `overlay_paths`
(`["title", "subtitle"]`): for 48 products with 10 KB of French each the whole read costs about
7 ms and the two paths far less.

It is one query whatever the number of ids, and none when `locale` or `ids` is empty. Each path
falls back by itself: `fr-CA`, then `fr`, then the store's text. In the store's own language the
store's text always wins. Call it once per kind, not once per row.

The overlay compares the asked locale with `store.locale` as written, so whoever writes
`store.locale` (and a storefront's `locales`) stores `text.canonical_locale(tag)`.

| Kind | `id` is | Paths |
|---|---|---|
| `Product` | product ID | `title`, `subtitle`, `description`, `seo.title`, `seo.description`, `content.<key>`, `options.<code>.label`, `options.<code>.values.<code>.label`, `media.<media id>.alt`, `limits.unavailable_steps.<step>`, `limits.unavailable_options.<step>.<option>` |
| `Collection` | collection ID | `title`, `description`, `seo.title`, `seo.description`, `content.<key>` |
| `Attribute` | attribute ID | `label`, `unit`, and for `choice` and `multi_choice` `values.<value>`; the value stays what is filtered by |
| `Configurator` | configurator ID | `steps.<id>.label`, `steps.<id>.help`, `steps.<id>.options.<id>.label`, `.help`, `.unavailable`, `.unavailable_message`, `.media.alt`, `steps.<id>.fields.<id>.label`, `.help`, `steps.<id>.fields.<id>.options.<id>.label`, `steps.<id>.rules.<id>.message`, `price_tables.<id>.label`, `fees.<id>.label` |
| `Page` | page ID | `title`, `summary`, `body_markdown`, `seo.title`, `seo.description` |
| `Menu` | menu ID | what `text.menu_label_paths(urls)` gives for the url of every item in reading order: `items.<url>.label`, the second of one url `items.<url>~2.label`. Never build it by hand |
| `Discount` | discount ID | `title` |
| `ShippingRate` | `<zone ID>/<rate code>`, the same for each currency's row | `name`, `description` |
| `Storefront` | storefront ID | `name`, `contact.hours`, `policies.<code>.title` (the storefront's links, else the store's) |
| `Market` | market ID | `name` |

What the shop itself says to a shopper is not a translation: it comes from the catalogues
`src/text/en.blood`, `fr.blood` and `de.blood`. `text.say(locale, key) -> Option<str>` gives the
closest one, else English; a `Next.message` uses its `code` as the key. Add a new key to all three:
`blood test` names what a catalogue lacks.

The configurator engine speaks English, and it also runs in the shopper's browser, so its own
messages are translated inside it: pass every `problems[].message` and `summary[].value` of a
`Configuration` through `engine.words.say(locale, message)`, on the server after laying the overlay
over the document. Its messages come back translated (numbers with the language's decimal mark),
everything staff wrote comes back as it is.

## Names that changed with the `engine` and `cart` packages

For a branch written before them. After merging `main`, run

```sh
git grep -lE 'kit\.(FieldError|Problem)\b' -- '*.blood' | xargs -r sed -i -E 's/\bkit\.FieldError\b/engine.ProblemField/g; s/\bkit\.Problem\b/cart.types.Problem/g'
```

then `blood check`, which finds the rest.

| Old | New |
|---|---|
| `kit.FieldError` | `engine.ProblemField` (`kit.field_error` is unchanged) |
| `kit.Problem` | `cart.types.Problem` |
| `kit.money(amount, currency)` | `kit.money(amount, currency, locale)`; `kit.money_of(m, locale)` |
| the `locale` to pass | the shopper's: what `kit.need_locale(asked, cart_locale)` settled (or `kit.Ctx.locale()`), never the market's own `locale` |
| a time in a storefront reply | `shop_time(col, ${zone})`, `let zone = kit.Ctx.zone()`; admin replies and events stay UTC |
| `kit.adopt_store(id)` | the same call; it now `needs { sql.Db }` and may fail `sql.Error` |
| `store.Policy` (`body_markdown`) | `cart.types.Policy` (`code`, `title`, `url`) |
| `src/engine/…` | `packages/engine/src/…` |

## What a cart reads of an order

While an order waits for payment its cart shows the order's own rows (`src/cart/open.blood`), so
checkout writes these. Amounts are `bigint` minor units of `orders.currency`. **As charged** means:
with tax inside in a tax-inclusive market; without tax where tax is added on top, and for a
tax-exempt company.

| `order_line` column | Type | Holds |
|---|---|---|
| `cart_line_id` | `text` | the cart line it came from; a line without a match is not shown |
| `unit_amount` | `bigint` null | one unit, as charged; null when not priced |
| `line_charge_amount` | `bigint` | the once-only charge, as charged |
| `discount_amount` | `bigint` | taken off `unit_amount` x quantity + `line_charge_amount` |
| `total` | `bigint` | that less the discount, **plus tax** where tax is added on top |
| `configuration` | `jsonb` null | a `cart.types.Configuration`, amounts as charged, no private value |

- A cart finds its order through `cart.order_id`, set together with `status = 'completed'`.
- Lines are shown in `order_line.position` order, each with the quantity of its cart line.
- `ready: true` can come with `needs_confirmation: true` and a null price. Checkout makes that
  order `awaiting_confirmation` and charges nothing.

| `orders` column | Type | Holds |
|---|---|---|
| `number` | `bigint` null | |
| `status`, `hold`, `placed_at`, `quote_id` | | it waits for payment while `pending_payment` with the other three null |
| `express` | `boolean` | |
| `subtotal` | `bigint` | goods as charged, before discount and before tax added on top |
| `discount_total` | `bigint` | off the goods |
| `shipping_total` | `bigint` | delivery as charged |
| `tax_total` | `bigint` | all tax, inside or on top |
| `total` | `bigint` | what is owed, tax included |
| `total_is_partial` | `boolean` | something is still to be priced |
| `payment_due_at` | `timestamptz` null | |
| `discounts` | `jsonb` | array of `cart.types.Discount` |
| `taxes` | `jsonb` | array of `cart.types.Tax` |
| `shipping_rate` | `jsonb` null | the one `cart.types.ShippingOption` chosen |

Store credit is the sum of the order's `payment.amount` with `provider = 'store_credit'`. A `jsonb`
value that does not decode is logged as `cart_order` with the order's or line's ID and left out.

## Stock, delivery, tax and discounts in a checkout

Call these inside the order's own transaction, with the order's rows locked in the order of
contract section 7:

**quote, cart, order, payment, company, customer, credit account, discounts by ID, discount codes
by ID, stock by (variant, location)**, and the order number counter last.

`count_uses` locks discounts and codes; `reserve`, `release`, `ship` and `restock` lock stock.

```blood
pub fn rules.load_rules(ask: rules.RuleAsk) -> rules.RuleFacts needs { sql.Db } fails { sql.Error }
pub fn rules.cart_facts(facts: rules.RuleFacts, cart: rules.RuleCart) -> engine.CartFacts
pub fn rules.count_uses(store: str, order_id: str, email: str, uses: Vec<rules.RuleUse>) -> Vec<str>
pub fn rules.give_back_uses(store: str, order_id: str)
pub fn stock.reserve(store: str, order_id: str, lines: Vec<stock.StockLine>) -> Vec<stock.StockShort>
pub fn stock.release(store: str, order_id: str)
pub fn stock.ship(store: str, takes: Vec<stock.StockTake>) -> stock.StockShipped
pub fn stock.restock(store: str, takes: Vec<stock.StockTake>) -> Vec<stock.StockShort>
```

| When | Calls, in this order |
|---|---|
| Pricing a cart | `load_rules`, then `cart_facts`; they only read |
| Placing an order | lock the cart; insert the order and its lines; credit account; `count_uses`, `reserve` |
| Cancel and expiry | lock quote, cart, order; `give_back_uses`, `release` |
| Dispatch | lock the order, `ship` |
| Return received | lock the order, `restock` |
| Late payment | below |

- **The order number** is taken only when the order is placed (awaiting confirmation, confirmed,
  on account, or provider money recorded), last in that transaction. Never for `pending_payment`.
- **`cart_facts` needs everything about the shopper and the lines** that rules cannot read: none of
  `RuleCart`'s fields has a default. `RuleAsk.country` and `region` are the destination's, else the
  market's first country.
- **`RuleFacts.currency_withdrawn` means a cart's checkout refuses.** Reading the cart still works,
  with what needs a conversion unknown. `quotes.accept` does not refuse: it runs the checkout
  transaction with the amounts stored in the offer (contract section 7, *A withdrawn currency*), and
  takes none from `load_rules`, which gives converted rates as unknown.
- **A non-empty answer means refuse the request.** `count_uses` answers the discounts that are used
  up and `reserve`, `ship.short` and `restock` the lines that cannot be done. Each then wrote nothing
  of its own, but what ran before it in the transaction has, so fail the request. A late payment is
  the exception.
- `ship.not_held` names lines of tracked variants that never held stock. The rest is shipped; put
  them on the order for staff.
- **Call each once per transaction with all its lines.** Two calls start the lock order over and
  can deadlock.
- Serving zone and `duties_unpaid`: `rules.serving_zone(facts.zones.view_of(), to)` names the
  zone. A part of a postcode: show no price when `rules.zone_undecided(zones, country, part)`.
- Arrival dates: `engine.arrives(dispatch, today, time, lead, min_days, max_days)` with the store's
  local date and time from Postgres; `lead` is none whenever the start is not known.

### A late payment

The full script is flow 5, *A late payment*, in `docs/data-model.md`: one
transaction, a savepoint around the revival, the payment committed whether or not the order
revives. The request must **never** fail on a shortage: a rollback would lose the payment, and the
webhook's retries would fail the same way for ever. What these functions do in it:

- Inside the savepoint, in this order: the credit account (`credit.lock_order`, only when the order
  had spent credit), `count_uses`, `reserve`, then the order number from the store's `counter`, then
  `confirmed` (the database refuses it without a number) and the rest.
- **Every failure inside the savepoint ends the same way**: a non-empty answer of `count_uses` or
  `reserve`, a refusal from `credit` (a deleted customer's account is one) or anything else, except
  a deadlock or serialisation error. That way is `rollback to savepoint`, which undoes uses, stock
  and the number and releases their locks. `count_uses` alone would otherwise burn a single-use code on a
  cancelled order.
- Then the payment is marked `late` (`payment.late`), `hold = late_payment` where no hold is set
  (one that is set stays), event `payment.late`, the order number (provider money is recorded) and
  commit.
- **The same for every payment that may not revive its order at all**: cancelled by staff or the
  shopper, cart changed since, quote gone, the cart has another order by now, or a second capture on
  a confirmed order (which keeps its status). It never returns silently.
- A deadlock or serialisation error stays an error: `kit.tx` runs the whole transaction again.

## Traps

- **A panic or failed overflow check in a handler stops the whole process.** Postgres rolls the
  transaction back, but every request in flight is lost. Index with `v.get`, use checked
  arithmetic on values from outside, and run the server under a supervisor that restarts it.
- **A closure takes its services from where it is created, not where it is called.** That is why
  `answer` is a named function and why the transaction is opened in `app/server.blood` around the
  `mount` calls. A `provide` added inside `kit.serve` would not reach any handler.
- Writes that touch several rows of one store can deadlock. It is retried, but each one costs a
  second of waiting; lock one parent row first, as `store.upsert_market` does.
- A connection that breaks during a request is reopened without the timeouts until the next request.
- Past 256 requests waiting for a worker the server answers 503 itself, as plain text.
- A body over eight times the limit is refused by the transport, in plain text.
- An unmatched path under load, and the transport's own 400 and 408, are not all written by the
  kit.
- What an order keeps as JSON (`configuration`, `product_facts`, `shown`, `discounts`, `configurator_limits`)
  outlives the release that wrote it. A change of its shape needs a migration that rewrites the kept
  rows, or a reader that takes both; otherwise an old order answers 500 the day the shop updates.

## Files and private answers

Prescriptions and photos of faces are medical data. Never put a private answer or a file's content
in a reply, a log, an error, an event or a list. Call `src/files/`; do not query its tables.

All of these work inside the caller's transaction (a POST already has one).

Those a shopper or staff reach through you check the caller themselves: a secret key with `write`,
or whoever `kit.need_open` lets in; for a company's cart a member of that company, and a `viewer`
changes nothing. They need `{ sql.Db, sql.pg.Pg, kit.Ctx, std.sys.Stdio }` and fail
`{ http.Answered }`.

```blood
files.put_answers(line: files.Line, answers: Vec<files.Answer>)   // upsert by field
files.clear_answers(line: files.Line)                             // before a new set
files.read_answers(line: files.Line) -> Vec<files.Answer>         // to evaluate, never to return
files.attached(parent: files.Parent) -> Vec<files.FileInfo>       // for engine `facts.files`
files.copy_to_quote(from_cart: str, to_cart_id: str, lines: Vec<(str, str)>) -> Vec<(str, str)>
files.erase_customer(customer: str) -> Vec<files.KeptOrder>      // `me.delete`: {order, until, unread}
files.export_customer(customer: str, staff_key: str) -> files.CustomerData   // `me.export`
```

These do not check the caller, and need `{ sql.Db }`:

```blood
files.to_order(store: str, cart_id: str, order_id: str)   // fails { sql.Error, files.MoveRefused }
files.to_cart(store: str, order_id: str) -> bool          // fails { sql.Error }
files.purge_due(limit: u64) -> files.Purged               // fails { sql.Error }
files.swap_ids(json: str, pairs: Vec<(str, str)>) -> str  // pure
files.move_answer(refused: files.MoveRefused) -> http.Answered   // pure
```

`Line` is `Cart(line_id)` or `Order(line_id)`; `Parent` is `Cart(id)` or `Order(id)`;
`Answer { field: str, value: kit.Json }`.

- `put_answers` does not check that a file ID in a value is one of `attached`; the engine does.
  `put_answers` and `clear_answers` answer 409 for a cart that is not open and for a cancelled
  order.
- `attached` leaves purged files out: a purged answer is no answer, so the cart shows the question
  open again.
- Deleting a cart line or cart deletes its private rows.
- `to_order`: checkout, quote accept, late payment. Call it **after** the order lines are
  inserted, **each with its `cart_line_id`**. Private answers follow that ID; only files that an
  answer on those lines names go to the order, the rest stay with the cart and its clock. It fails
  with `MoveRefused { reason }`, having moved nothing: `NotThisCart`; `Purged` (a file or answer it
  would take has expired: the shopper gives it again); `LeftBehind` (a line with a private answer, or
  that names a file, has no order line). Turn it into the reply with `catch { files.MoveRefused { reason } => fail
  files.move_answer(files.MoveRefused { reason }), ... }` so the transaction rolls back.
  Take the cart out of `open` in the same transaction, or a waiting write lands on the cart line.
- `to_cart`: reopen and expiry. Set the order `cancelled` **first**: false, with nothing moved,
  otherwise. Gives answers and files back and restarts the cart's clock. Restart `expires_at` in
  the same transaction.
- A move replaces what the target line already holds for the same field.
- `copy_to_quote`: the quote cart must be `quoted`, of the same customer and company, and its
  `quote` row must already name `from_cart` as `source_cart_id`. `lines` pairs old and new cart
  line IDs, inserted before the call. It copies the files those lines' answers name, returns old
  and new file IDs (rewrite the new lines' `cart_line.answers` with `swap_ids`), answers 409 when
  one has expired or the quotes of this cart would hold more than `uploads.mb_per_cart`, and 429
  over the store's hourly bytes.
- `erase_customer` and `export_customer` cover the person's carts, orders and quotes. The customer
  themself, or a secret key (`write` to erase, `private` to export). For a staff export pass the
  request's API key text: the read is recorded first, in the same transaction. Each exported file
  has `url` (`/v1/me/files/{id}`, or the admin address in a staff export), `null` once purged.
- `erase_customer` refuses with 409 `open_orders` while an order of theirs is neither completed nor
  cancelled, staff too. It empties what is on carts and quotes and every file never given as an
  answer. On finished orders it follows the store setting `private_on_delete`: `keep` (default)
  leaves the answers and the files given, and returns each such order with `until`. What stays is
  anonymous: a file is renamed `file.<ext>` with purpose `file`, and text steps and text fields of
  forms are emptied (`orders.note`, `cart_line.answers`, `order_line.configuration` and other order text are
  the caller's to blank; `unread` marks an order whose answer stayed whole because its configurator
  could not be read); `erase` empties
  them and returns nothing. What a company's carts, quotes and orders hold is neither emptied nor
  exported: it stays with the company. An `unread` order also raises the event
  `order.private_data_unread`. Call it before anything else in `me.delete` that a refusal should stop.
- `purge_due` is for the job runner: one batch per transaction, until `checked` is 0. The runner's
  `purge_old_data` calls it hourly, and `bloodshop purge` on demand.

A repeated copy of bytes: each quote request stores its files again. Sharing them would need the
bytes in their own table, counted by the rows that point at them, and a purge that empties them
only when the last of those is due.

The purge clock: a cart's data 30 days after the cart's or the row's last write (`cart.updated_at`:
touch the cart when you change its lines), or as soon as the cart expires; a quote cart's, 30 days
after the later of `quote.ended_at` and the cart's last write, never while `requested` or
`offered`; an order's `private_retention_days` (store setting, 730) after `cancelled_at` or
`completed_at`.

### Saved prescriptions

A signed-in customer keeps up to 20 (`saved_prescription`, `src/files/rx*.blood`): typed values or
a file, private like an answer. Lists carry no values; a staff read needs `private` and is recorded.
`prescription_id` on `carts.add_lines` or `carts.update_line` fills the lens form of the line, which
is then checked like anything typed. `prescription_rules` says how old an eye test may be: words
only, unless the shop set `refuse`. They go with the person, or after `private_retention_days`
without use.

## Companies

`src/company/` owns every company table (`company`, `company_member`, `company_invite`, company
addresses). Other domains call these, never a query of their own. Every one works inside the
caller's transaction.

| Call | Gives |
|---|---|
| `company.memberships(store, customer_id)` | `Vec<company.Company>`: `companies[]` of `me.get`, every status |
| `company.apply_from_sign_up(store, customer_id, application)` | the company ID; 409 `not_offered` on a retail storefront |
| `company.application_faults(lang, "sign_up.company.", application)` | what is wrong with the form, for `auth.request_code` |
| `company.offered()` | whether this storefront takes applications |
| `company.invites_for(store, email)` | the open invites of a proved address: `invites[]` of `auth.sign_in` |
| `company.take_cart(store, cart_id, customer_id, company_id)` | the company cart rule (buyer or admin, `use_credit` off), after you checked the `Cart-Token` |
| `company.account(store, company_id)` | `Option<company.CompanyAccount>`: name, status, currency, terms days, tax exempt |
| `company.on_terms(account, currency)` | whether an order in this currency goes on account |
| `company.leave_companies(store, customer_id)` | `me.delete`: 409 `last_admin`; closes and blanks their invites |

`auth.request_code` refuses a sign-up form with a company when `!company.offered()` (409
`not_offered`), and checks it with `application_faults`, before any code is sent.

Sign-in (after the code proved the address, `store` from the key). Lock the cart in hand first,
then apply (it locks the company, then the customer), and only then write to an existing customer
row:

```blood
    // 1. `for no key update` on the cart in hand, if there is one.
    // 2. A form kept from another storefront must not fail the sign-in, so ask again:
    if sign_up.company is .Some(form) {
        if company.offered() { let _ = company.apply_from_sign_up(store, customer, form)? }
    }
    // 3.
    let companies = company.memberships(store, customer)?
    let invites = company.invites_for(store, email)?
    // The session acts for a company when exactly one membership is approved
    // (`customer_session.company_id`); then `take_cart` on the cart in hand.
```

`me.delete` calls `leave_companies` before it locks the customer row.

`application` is `company.CompanyApplication { name, vat_number, registration_number, website,
address: Option<company.Address> }`; use these types in the sign-up form. `company.Address` is the
contract's `Address`.

### As staff keeps it

`PATCH /admin/companies/{id}` changes only what is sent. There is no `version`: every change takes
the company row, so two people changing different fields both keep theirs, and `company.updated`
(`before`, `after`) tells what each did. Orders keep their own copy of their addresses; nothing
copies the company's name afterwards.

Company addresses and a person's are one book: `people.owned_addresses`, `save_owned_address` and
`remove_owned_address` take an `AddressOwner`, and `people.postal_faults` is the only set of address
rules (applications too): they ask what a cart asks of the country (`cart.address.check`), so a saved address is not refused there for its form. Which countries there are, and their names, is one list: `cart.address.exists`, `cart.address.name(lang, code)` and, for a list in the reader's order, `cart.address.sorted(lang, codes)`. Hold the owner's row first (`lock_row`, `kit.hold_person`). A removed
default passes to another address. `me.addresses` of a session acting for a company lists the
company's first, with `company_id`; `me` operations cannot change them.

Staff may take the last admin out (`companies.remove_member`); `CompanyRecord.needs` then says
`no_admin`. As with leaving, the company keeps its carts, quotes and orders, and once nobody is left
its addresses lose the contact's name and phone.

### Ordering on account

Lock in this order (contract section 7): quote, cart, order, payment, **company**, customer, credit
account, discounts by ID, codes by ID, stock. An order's charge entry is written **once**, at
checkout or by `confirm`, so there are two checks:

| Operation | Check | Then, in the same transaction |
|---|---|---|
| `carts.checkout`, `quotes.accept` | `check_terms(locked, Orderer.Buyer, total, currency)` | the order with its number, `status = 'confirmed'` and `terms_due_at`, **its charge entry**, stock |
| admin `confirm` | `check_terms(locked, Orderer.Confirming(order.customer_id), total, currency)` | the number with or before `status = 'confirmed'`, `terms_due_at`, **its charge entry** |
| `orders.pay` with `invoice` | `check_terms_to_pay(locked, order_id)` | in one statement the number, `status = 'confirmed'` and `terms_due_at`; then the rest of `place_order()`; **no charge entry, no stock, no new payment row** |

The database refuses `confirmed` without a number (`orders_number_needed_check`), so the number comes
before it or in the same statement.

After the writes of each of the three, `payment_status` then comes from the ledger's one function (`after_ledger`, data-model.md): never set it by hand
(`on_account`, or `paid` at a total of 0).

`orders.pay` with `invoice`, in this order (contract section 12):

1. In the transaction that takes the lease, lock the order, then the company, and run
   `check_terms_to_pay`: a refusal then closes nothing.
2. Close a live payment (section 7, second attempt).
3. In the next transaction, check the order as section 7 says and run `check_terms_to_pay` again.
4. In one statement give the number and set `status` and `terms_due_at`.
5. The rest of `place_order()`: `placed_at`, `order.placed`.

An order left `pending_payment` would be cancelled by expiry although the buyer was told it is on
account. The buyer is always `kit.need_customer()`, at checkout and `quotes.accept` too, never
`quote.customer_id` or `order.customer_id`: `Orderer.Buyer` and `check_terms_to_pay` read it
themselves, so a viewer or somebody with only a link cannot order on account in the buyer's name.

```blood
    // 1. the quote / cart / order / payment locks, then:
    let .Some(locked) = company.lock_company(store, company_id)? else { fail kit.not_found() }
    // 2. BEFORE writing anything about the charge or the terms:
    let terms = company.check_terms(locked, company.Orderer.Buyer, total, currency)?
    // 3. `terms_due_at = now() + terms.days`, and the rest of the row's "Then".
    //    (`orders.pay`: `company.check_terms_to_pay(locked, order_id)?` in step 2.)
```

- `total` is the order total, in minor units of the order's currency.
- `check_terms_to_pay` reads what the order owes itself. It answers 409 `conflict` for an order
  already on account, not waiting for payment, held, or not charged yet.
- `confirm` chooses between `on_account` and `pending_payment` without provoking a refusal: after
  `lock_company`, `company.account` and `company.on_terms(account, order.currency)`. A company on
  terms over its limit is still refused by `check_terms`.
- `lock_company` outside a transaction, or a lock kept past it, is refused by the checks (500), so
  it cannot pass a limit unnoticed.
- `company.company_exposure(locked)` is what the company owes on account. It counts orders with
  `terms_due_at` or `payment_status = 'on_account'`, so **set `terms_due_at` when an order goes on
  account and never clear `terms_due_at`**.
- Paying now needs no check: `order_limit` and the credit limit cover orders on account only. That a
  member with an `order_limit` orders in the company's currency only (contract section 12) is the
  cart's and checkout's to enforce: `memberships` gives `order_limit` and `currency`.

### Branches and quantity rules

A company may have branches (`/v1/admin/companies/{id}/locations`): a delivery address, an invoice
address, days to pay and a VAT number of its own, and the members who buy for it. A member named on
any branch buys for those only; a member named on none, for any. The SQL function
`company_location_of` is the one answer to "which branch is this for": the one chosen where the
buyer may, else their first by name where they are tied, else none. Choosing a branch
(`company_location_id` on a cart) writes its addresses into the cart. Days to pay are the branch's,
else the company's; the currency and the credit limit stay the company's, so the limit counts every
branch together. A company without branches is as it was. Company admins do not manage branches.

A tax ID of a company or branch is checked in the background with HMRC or VIES
(`src/company/tax_check*`). A database trigger queues it whenever the number changes, so no caller
has to. The answer is shown; it changes no tax and blocks nothing.

Quantity rules (`/v1/admin/quantity_rules/{key}`) set a minimum, maximum and step for a variant or a
product, for all or for the buyers of a price list. One rule counts per line: a list's before
everyone's, the higher list first, then a variant's before its product's; a product's rule counts its
lines together (`src/price/quantity.blood`). A broken rule is a basket blocker with the nearest
allowed numbers; adding a line is not refused. Product reads do not show the rules yet.

### Order lists

A signed-in person keeps named lists (`/v1/me/order_lists`): variant, quantity and their own
reference, never a price. A list is their own, or `shared` in the company acted for: its viewers
read it, its buyers and admins change it, and only the person who made it shares it or takes it
back. At most 200 lines a list, 100 of a person's own and 100 shared in a company.

`…/{id}/cart` puts a list into the basket named (with its `Cart-Token`) or into a new one, through
the same code as ordering again (`src/cart/refill.blood`): what cannot be bought (not on sale, out
of stock, an answer such as a prescription is needed) is named in `unavailable` and the rest goes
in. `/v1/me/orders/{id}/order_list` makes a list from an order; custom lines cannot be in one.
Staff read a company's shared lists (`/v1/admin/companies/{id}/order_lists`). Erasing a person
removes their own lists; a shared one stays with the company, without them. A company that is not
approved (suspended or rejected) reaches none of its lists.

## Safe to change together, safe to rehearse

Nothing here is written per record (`src/app/guard.blood`, rules in `src/kit/version.blood`).

- A staff `GET` whose path also takes a `PATCH`, `PUT` or `DELETE` answers an `ETag`, made from the
  reply (without a query string). Such a write takes `If-Match`: the server holds an advisory lock on
  the record, reads it through that `GET` in the write's transaction and answers 412
  `precondition_failed` with the present `ETag` and the fields that changed. So give a record staff
  can change a single `GET` on the same path (a list, with `limit` or `cursor`, gives no version).
  When that read refuses or finds nothing, the write with `If-Match` is refused. An `own_tx` write refuses `If-Match`.
- `?dry_run=true` runs the handler and never commits. It is taken on every `DELETE` and on any write
  of the resources in `kit.REHEARSED`; never on an `own_tx` write. **A handler of those must do
  nothing outside its database transaction.**
- On `PUT`, `PATCH` and `DELETE` a handler need not ask `kit.replay()`: the server keeps the reply,
  encrypted, for the key's 24 hours. A replayed answer has `Idempotency-Replayed: true`.

## Idempotency keys

The server takes `Idempotency-Key` on every POST, PUT, PATCH and DELETE made with a key, except sign-in, `configure`, MCP
(`kit.takes_key`) and a POST whose doc comment says `Reads only.`. A key is 16 to 200 visible ASCII
characters; a header that is empty or not that is 422, never ignored. A handler that makes something
does two things:

```text
if kit.replay() is .Some(id) { return read_it(id)? }   // after the access checks, before any state check
let id = insert_it()?
kit.Ctx.made(id)                                       // in the transaction that makes it
```

- The row is completed in that same transaction (the server's, or the `kit.tx` of an `own_tx`
  operation), so the work and the key are saved together or not at all. A repeat gets `.Some(id)`,
  runs the access checks again and builds the reply from the resource as it is now; a holder token
  in it is the same as before. For a POST no key, reply body or token is stored, only hashes.
- **Every POST that takes a key does both**, also one that only acts on a resource. It names what it
  made: a refund names the refund, not the order.
- In a wrapped handler, one that did not ask or named nothing is answered `internal` and rolled back.
- In an `own_tx` operation, `kit.tx` refuses before its body when `replay()` was not asked. A success
  that recorded nothing is answered `internal` and **keeps the key** for 24 hours (repeats get
  `idempotency_in_flight`), because what it wrote cannot be taken back. So does a refusal after a
  `kit.tx` committed a write or a row lock and nothing was named.
- **`own_tx`: call `made` in the first `kit.tx` that writes**, which with a provider is the one that
  creates the row, before any provider call. A replay then **resumes** what is unfinished for that
  row.
- Write only inside `kit.tx`. A server that dies, or a run over 60 seconds, before `made` is committed
  lets a repeat run the handler again.
- A refusal is never stored: while nothing is committed, the key is free again.
- A POST marked `Reads only.` runs in a read-only transaction, so Postgres refuses its first write.
  The server does not start if it is also in `own_tx`.
- `kit.need_key()?` gives the SHA-256 of the key, also on a repeat, for an operation that must have
  one (422 without) and stores it.
- What may no longer be handed to whoever holds the key is `kit.key_mismatch()`. **`carts.create`**:
  without a holder token the key is shared by everyone using the publishable key. Once the cart has
  a customer, company, email, phone, name or address, a replay is that mismatch, except to the
  signed-in customer it belongs to (acting for its company, if it has one) and to a secret key.
- The same key with another path, query or body is 409 `idempotency_mismatch`. While the first
  call runs it is 409 `idempotency_in_flight` with `Retry-After`. A claim left by a crash is free
  after 60 seconds. Keys are kept 24 hours.
- A key belongs to the store, the operation and the holder: the cart, order, quote or customer token
  **that the route takes** (always the API key under `/v1/admin`), else the API key.

### Purge

Rows older than 24 hours are no longer used. The runner's `purge_idempotency` job deletes them.

## Mail

A shop may word a mail itself (`PUT /v1/admin/mail_wordings/{kind}/{locale}`): subject, a paragraph
under the title and one at the end. A new kind names its `{fields}` in `mail.wording_fields`; a
secret is never one.

A mail that tells of a change is queued in the transaction that makes the change. It holds IDs,
never a code, link or private answer; the words are made when it is sent.

```blood
    let _ = mail.queue(store, mail.Notice {
        kind: mail.Kind.Invite,
        to: email.clone(),
        locale: kit.Ctx.locale(),
        storefront_id: .Some(front.id.clone()),
        subject_id: invite_id.clone(),
    })?
```

`kit.Ctx.locale()` is right for a mail about the request; a mail about a cart or order takes that
row's `locale`. `subject_id` is the row named on the variant of `mail.Kind`.

The runner (`mail.send_next`) reads what the mail tells when its turn comes, in
`mail.load_facts` (`src/mail/load.blood`). The words and the look of every kind are built and
tested already (`mail.Facts` in `facts.blood`, a filled example of each in `samples.blood`), but
**a kind without an arm in `load_facts` is marked `failed`**. Whoever first queues a kind adds its
arm, in the same change:

| Kind | Queued by | `subject_id` | Facts to read |
|---|---|---|---|
| `OrderPlaced` | d8 | the order | `OrderFacts`, with what was paid by then |
| `OrderPaid` | d9a | the order | `OrderFacts` |
| `AnswerNeeded` | d8 | the order | labels of what is missing, never an answer |
| `Shipped` | d9b | the shipment | its lines, carrier, tracking, what is still to come |
| `Refunded` | d9a, d9b | the refund | `RefundFacts` |
| `QuoteOffered` | d10 | the quote | lines, sums and expiry |
| `CreditIssued` | d3b | the `credit_entry` of kind `issue` | written; nothing queues it yet |

**One moment, one mail.** An order that is paid as it is placed (card, wallet, store credit) gets
one mail: d8 queues `OrderPlaced`, and it shows the paid row. It does not also queue `OrderPaid`.
`OrderPaid` is only for money that comes later, after that mail went without it: an invoice, a
bank transfer, an order staff confirmed first (d9a). When a provider confirms a checkout's payment
a moment after the order exists, queue `OrderPlaced` with the confirmation, not before it.

`OrderFacts` keeps paid and owed apart: `credit_used` is store credit, `paid` is money received by
card, wallet, bank or hand, `due` is the ledger's `owed` (shown only above 0). `RefundFacts` lists
the units `taken_off` (not shipped) or `returned` with their amounts, `delivery`, what is still
`to_come`, and in `parts` where the money went: `Card`, `ByHand`, `StoreCredit` or `Invoice`
(`to: account`, which is never worded as a refund). Units taken off with `money: false` have no
parts; if that leaves no `refund` row, d9a picks the row that names them (the `order_event`) as
`subject_id`, and the loader tells the two apart by the ID's prefix.

An `Item.picture` is the line's picture, a path of the storefront or an `https` address; the mail
shows it 64 px square. `Sums.tax_name` is the order's name for its tax when it has one, and
`tax_included` false puts the tax above the total.

Return `Loaded.Stale` when what the mail tells is no longer true (a cancelled order sends no
"order placed"), and filter every read by the store. `page` is the storefront path of the page the
mail links to; for a guest it carries whatever opens it, and is then a secret: make it at send
time and never store it. Amounts are minor units; dates are `YYYY-MM-DD` in the store's time
zone. A new kind is a variant in `Kind` and `Facts`, its texts in `src/text/mail.blood` (all
three languages) and a sample.

The sign-in mail holds a code, so it is not stored. `mail.Mailer.send(shop, mail.Letter { … })`
sends it after the commit, between `Mailer.reserve()` and `release()`; only `src/people` does
that. `mail.Sender` is the server's implementation, `mail.LogMailer` the one for tools.

## Payments (`src/payment`)

No code outside `src/payment` calls a provider (`Provider` is not public). A domain uses:

- `payment.with_payment(store, want, before, after)` and `payment.with_refund(..)`, from an
  `own_tx` operation or a job, never inside a transaction (they refuse, also inside a `kit.tx`
  body). `before` runs in the first transaction and answers `Step.Call(Go { id, .. })` or
  `Step.Stop(value)`; under an `Idempotency-Key` it is the step that calls `kit.Ctx.made`. `after`
  runs in the last one with quote, cart, order, payment (and refund) locked. Both may run again
  after a deadlock. **`after` returns a refusal as a value** (`Ok` of its own answer), never as an
  error: an error rolls back what was heard.
- `after` is given a **verdict**: `report`, the `decision` already taken under the locks,
  `close`, a payment of the order that must now be closed (its `next_at` is already now: close it
  at once or leave it to the runner; it can be the report's own payment. After a `Want.Close` call
  leave it to the runner, never close it again in a loop), and `unrecorded`,
  another payment of the order holds money that is not written yet. `Declined` and `Closed` are already written to the
  payment. Every other decision is a ledger flow of `docs/data-model.md`, run in the same
  transaction: the claim is given back there. `Contradicts` writes nothing: log it for staff. For a
  refund, `Settle` and `Fail`.
- The answer is `Outcome`:
  - `Done(value)`.
  - `Busy`: another caller holds the row; everything `before` wrote is rolled back. A `Look`
    never gets it.
  - `Lost`: the claim ran out; nothing was written.
  - `Unrecorded`: the provider took money and it could not be written. The payment is marked
    (`unrecorded_at`), shown to staff and tried again; answer the shopper `poll`, never an error.
    It also comes when `after` returns without the money on a `paid` row, when the commit
    happened and its reply was lost, and under `Create` while another payment of the order is
    marked (nothing is written then).
  A provider that cannot be read or did not answer is `Said.Unknown`, not an error. When as many
  requests wait on providers as half the workers, the call fails 503 with `Retry-After`.
- `Want`: `Create`, `Look`, `Close`. **`Create`** where the shopper wants to pay: checkout, a
  repeat of it, `orders.pay` for the new payment. **`Look`** where somebody only asks: the
  shopper's poll, `payments.get`, a webhook. It never creates, so a payment that never reached the
  provider is resumed only by `Create`. **`Close`** before cancel, expiry, reopen and before
  another payment. `Look` takes no claim (only to close an order it finds it must), works on a
  payment of any status without moving it back, and asks the provider at most every 3 s per
  payment unless `Go.force` (a webhook, the runner; then the list by our ID is read too).
  `RefundWant`: `Send`, `Look`.
- A `Create` or `Look` of a live payment whose order is over or held runs as `Close` (a throttled
  poll does not: it stays within the 3 s).
- The method, `return_url` and `test_outcome` are kept on the payment row, so a resume that does
  not know them asks the same. **The caller checks `return_url`** (the kit's function) before it
  passes it.

**What to answer.** Write the reply from the stored row, never from `report`: the report is what
one provider order said, the row is what the server holds. A 503 from the desk during
`payments.get` is answered as `poll`. A webhook whose call ends `Busy`, `Lost` or `Unrecorded`, or
reports `Said.Unknown`, leaves its event unprocessed, to be tried again. While a send waits for
the provider's lag (and while a payment is marked) the shopper reads that we are checking with the
provider and must not pay again: `action.kind = "poll"`.

**Ask `payment.settled(store, order_id)` under the order's lock** before the order is cancelled,
expired or reopened, before it is given another payment, in `orders.pay` when it switches to invoice
or store credit, and in staff's `mark_paid`. `false`: a payment is live or holds money not written
yet; do nothing and answer "checking". After a `Close` that ended the live payment it is `true`
unless money is unwritten. It can be `true` while an order at the provider that the shopper was
never given may still be paid; money from it counts as late.

`Declined`, `Closed` and `Expired` mean the provider order can never take money again. A refused
card on an order that is still open is `NeedsAction` with `last_error`; the payment stays live with
its `error_code`.

**Money in other orders.** A provider that honours no key can hold two orders for one payment.
The call keeps one as ours, closes every other one that could still take money (once ours is
known), and hands each captured one to `after` in `report.others` (`ref`, `amount`, `currency`),
logged as `payment_captured_twice`. `after` records our own capture first, then writes for each a `payment` row of its own with that
`provider_ref` (`paid`, late, `hold = late_payment`), whatever the decision is, or the answer is
`Unrecorded`. One that a row already stands for is not handed over again.

**The runner** is one loop over `payment.due(limit)`, which names the call of each row and needs no
choice:

```
for d in payment.due(100i64)? {
    match d.call {
        .Payment(want, go) => with_payment(d.store_id, want, { _ => .Ok(.Call(go)) }, after)
        .Refund(want, go) => with_refund(d.store_id, want, { _ => .Ok(.Call(go)) }, after)
    }
}
```

It has its own desk (`payment.Counter(money, payment.new_waiting(), 1u64)`), so shoppers never
starve expiry. It runs the list again at least every minute. A row handed out stays away for 2
minutes (`DUE_GAP_S`) whatever becomes of the call, and the call moves `next_at` on. With a real
provider `serve` needs `WORKERS` of 2 or more.

| row | call |
|---|---|
| live, order waiting, no reference | `Create` |
| any other live one; one whose order is over or held is closed by that look | `Look` |
| ended or paid: money unwritten, another order not ended, for a day after the last send sent twice or never answered, for a day contradicted | `Look` |
| refund pending, no reference | `Send` |
| refund pending with a reference; for a day one sent twice or contradicted | `Look` |

**Refunds.** A send refused when sent again leaves the refund `pending` (`refused_at`), `failed`
only after an empty lookup 24 hours after the first send and 10 minutes after the last. More than
one refund at the provider under one ID is marked (`extra_at`), and `report.sent` and
`report.paid_out` count all of them. "All failed" is not believed while a send without an answer
may still be hidden. A refund done at the provider that `after` does not book is logged
(`refund_unrecorded`), marked and answered `Unrecorded`. One whose commit happened and lost its
reply is answered `Unrecorded` too, and is neither marked nor logged. A refund sent twice is read
for a day after the second send, also once `done`.

**Money heard and then gone.** When the provider takes a capture back before it could be written,
the payment keeps its mark while the runner reads on; open orders of it are closed. A reading counts
when every order the money was heard in can be read, none holds or can take money, and the list by
our ID answers. Once an hour (`GONE_AFTER_S`) has passed since the first such reading, with three
(`GONE_READS`) and none in between that says otherwise, the payment ends `failed` (a `paid` one, whose
extra order was taken back, stays `paid`), the mark goes and `payment.reversed {payment_id,
provider_ref, amount, currency}` is raised in the same transaction. A reading that says paid starts
the hour again; a provider that cannot be read counts as nothing. No ledger entry: nothing was
written. The order is then an ordinary unpaid one and `payment.settled` is `true`. The event takes
its store from `kit.Ctx`, so the runner adopts the row's store (`kit.adopt_store`) for each row of
`due`.

**A refund taken back** (`done` here, later `failed` at the provider, or the reverse) is
`Contradicts`: nothing is written, the books and the provider stay different, and only staff can
settle it (send the money again another way, or correct the books). Staff see the mark
(`refund.contradicts_at`, the same on a payment) and the runner reads the row for a day; the
shopper sees the refund as it was recorded.

A new provider is an arm in each method of `adapters.blood`. It ends every call within
`DEADLINE_MS`, answers a list whole or fails (a page it cannot fetch is an error, never a shorter
list), sends our ID as the idempotency key and as its reference, gives the order
`ask.due_at` where it can, captures automatically and in full, and sets `refused` with
`payment.refusal`. A reference is ID characters only (`payment.is_ref`); any other is an error.
`find` and `read_refund` answer EVERY order and refund under our ID. Keys are in
`Settings` (`STRIPE_SECRET_KEY`, `REVOLUT_SECRET_KEY`).

`test` keeps its books in `test_order` and `test_refund`. With a way of paying named,
`test_outcome` is `paid` (default), `redirect` (its page, `/v1/test_payments/{id}`; a decline there
refuses one attempt), `declined`, or `timeout` (the order is made and paid, the answer is lost, and
a lookup sees it 5 s later: the caller gets `poll`); without one the payment waits in a widget.
`PAYMENTS_MODE` is `off` (default), `sandbox` or `live`; `payment.offered` says which providers
take new payments. `test` is offered only in `sandbox`, or in `off` with no real provider's key.
`PAYMENTS_PROOF=true`, allowed only with `PAYMENTS_MODE=off`, makes `test` follow its `test_proof`
row (delays, lost answers, an ignored key, a lagging lookup).

## Running an operation from inside (`kit.Operations`)

The import runs a line as that resource's own `PUT`, and MCP runs a tool as its operation, through
`kit.Operations` (`src/kit/call.blood`, provided by `src/app/inside.blood`). `run(call, txn)` goes
through the same function as an HTTP request: the scope check, a closed storefront, a dead
session, the body limit, the checks on NUL, unknown query parameters and unknown fields, the
handler, its events, the localised reply and the problem body. `list()` is every operation of the
table with its method, path, parameters, scope, audience and shapes: keep no list of your own.

- **Who and which store** are fixed by whoever provides `Operations` (`Acting.Key` for a request's
  key, `Acting.KeyId` for a job), never by the call. A revoked key answers 401.
- **`Txn.Own`**: the same transaction, retries and `Idempotency-Key` as over HTTP. Have none open.
- **`Txn.Inside { tx }`**: a savepoint of your transaction, released below 400 and rolled back
  otherwise. You commit. `retry` means a deadlock or serialisation failure: roll back and run the
  whole transaction again. Operations that manage their own transactions and calls with an
  `Idempotency-Key` are refused.
- **After the commit:** an HTTP request does nothing once its transaction is through. Events,
  webhooks and mail are rows that jobs read, and prices settle inside the handler's transaction.
  So a rolled back call leaves nothing behind. If you add something that must happen after a
  commit, it has to reach `Inside` callers too.
- **Limits** keyed on a client count against the outer request's address (`client`); a job has
  none, so they do not apply to it. No admin `PUT` sends mail.
- Headers beyond the holder tokens and downloads are not carried.

## Imports (`src/import`)

A line is the `PUT` at `/v1/admin/<put>` followed only by parameters: a new admin `PUT` can be
imported at once. The key fills the path's parameters (cut at `/`), `locale` the `{locale}` one,
`storefront` is the query parameter. `ORDER` in `logic.blood` is the table of what refers to what.
A line whose resource reads the same before and after is rolled back and counts as `unchanged`.
A dry run is one transaction, rolled back at the end: while it runs, writes of that store that
need the same locks wait.

Lines are worked in file order (after the order of `ORDER`); where nothing else orders a list,
that is the order shown. A `stock` line is `POST /stock` under the level's lock, `unchanged` when
`on_hand` already is that. Other resources without a `PUT` fail with the call to use. The
`warnings` of a written line's reply are kept on its result; an `unchanged` line has none.

## Exports and bulk change (`src/bulk`)

Both work on any admin list through the store's own operations, run by the job that runs imports
(`bulk.turn`), as the key or person that started them.

- An export takes the list's own query parameters in `filter`, so a new filter needs nothing here.
  A list that `read` alone may not see is added to the check in `exports_create`.
- A bulk change needs a `GET` and a `PATCH` or `PUT` of one record with `write`, and a record
  named by its path alone: pages and menus, named by handle and storefront, are refused. A field
  goes into `set` only as the `GET` answers it at the top level; where the two shapes differ (a
  gift card's `status`) the row is refused.
- Preview runs each write in a transaction it takes back. The run locks the row, compares what the
  record reads as with the preview, writes and marks in one transaction.
- A `PUT` sends the record as read, without the members it answers `unknown_field` for. The write
  is refused when any field not in `set` then reads otherwise. So a `GET` shape that drops
  something its `PUT` would clear is refused, not lost.
- A record a bulk change wrote has an audit row with the change's ID as its request.
- A customer's erasure deletes the store's export files and the kept values of customers,
  companies and gift cards (`bulk.forget`).

## Planned changes (`src/planned`)

One call of a listed operation (`plannable` in `logic.blood`) kept until its time and run by the job
of the bulk changes, as the key or person that planned it.

- Planning tries the call with `dry_run` in a transaction of its own (`rehearse_plan` in
  `src/app/inside.blood`), so a new operation in the list must take `dry_run`. What it refuses is the
  answer.
- When due, the change and its mark are one transaction: what is refused then is rolled back alone,
  and stays `refused` with the reason, an event and a finding in the checkup.
- Changes of one record (store, resource and `params`) are made in the order of `at`, then `id`: `claim`
  passes over one while an earlier one is still `planned`.
- A try the database does not finish counts in `busy_tries`, one that takes the server down in `starts`;
  `given_up` in `logic.blood` says when either ends it as `refused`.
- The audit row has the plan's ID as its request.

## What an agent reads: the guide, the blueprint, the checkup and MCP

- `GET /llms.txt` and `/v1/guide` (Markdown), `/llms/parts.md` (the ready parts in full, keyless or with a key, like the guide), `/v1/blueprint`, `/v1/admin/checkup` and `bloodshop doctor <store>`. Pure text in `src/agent`; `src/app/agent.blood` gathers the facts by running operations with the caller's key.
- A guide names only operations in `Operations.list()`, so a new operation appears when it is served.
- `POST /mcp` (`src/app/mcp.blood`, `src/agent/mcp.blood`): stateless Streamable HTTP, 2026-07-28 and the `initialize` handshake. Tool names are operation IDs with underscores; schemas come from the OpenAPI document. A `pk_` key sees storefront tools, an `sk_` key the admin tools its scopes allow, and every call has HTTP's own scope check.
- A secret key's `tools/list` is the ten common calls plus `find_operations`, `describe_operation` and `call_operation` (`agent.COMMON`, `mcp_tools.blood`); `?areas=catalog,orders` or `?areas=all` lists tools of their own. Rights are still checked where the operation runs. Each tool's line is made once at start and is the same for every key; a list is picked from them for the caller at each request, so nothing made for one key is kept.
- Files: a body that is a file is the argument `file`, `{filename, mime, base64}` or `{url}` (secret key only, public https), up to 5 MB (`src/app/mcp_files.blood`); PDF, CSV and pictures come back as resource blobs or text.
- Resources `bloodshop://store/{llms.txt,blueprint,settings}` and the prompt `build_shop_front`.
- Webhooks that providers send are not tools.

## Lists

Describe a list once, in `src/kit/lists.blood`: its fields (name, kind of value, condition and one
line of help) and its sorts. The operation says `List: <name>.` in its doc comment and takes
`limit`, `cursor` and `@http.request(req)`; the parameters then appear in `/openapi.json`, the SDK
and the agent tools, and a wrong name or value is refused with the ones there are.

The area reads it with `kit.need_list("<name>", req, cursor)?`. `kit.list_conditions` writes the
ordinary conditions and the page's; push the `Own` ones and the store's onto them and join with
`sql.and_all`. Select `kit.list_key` for the cursor, order by `kit.list_order`, and give
`kit.list_cursor` to `kit.page`. Every filter needs an index.

## Test clock

`POST /v1/admin/test_clock/advance` makes a test shop's rows older; `now()` stays as it is. A new
table needs nothing when it has `store_id` or a foreign key to a table that has it: every
`timestamptz` and `date` column of it moves. To keep a table or column, add it with its reason to
`exceptions()` in `src/clock/logic.blood`; `tools/clock` (push hook) fails on a table it cannot
place. Moments written inside JSON, and tokens that carry their own end, do not move.

## Tags, own fields, outside IDs

`src/label` holds them for every domain: name a new record's operations in `labelled_operation`
and dispatch writes the `tags`, `fields` and `external_ids` sent, adds them to the reply and answers
`?external=system:id`. A list takes `?tag=` and `?field=` with one `label_fields` line.

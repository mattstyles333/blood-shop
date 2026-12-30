# Running Blood Shop

**Read this first.** Blood Shop is written in Blood 0.0.28, a pre-alpha language. The compiler,
its standard library and its TLS and Postgres packages are young and unaudited, and they change
without backward compatibility. For you that means:

- A fault can stop the whole server process (a panic or a failed overflow check is not caught).
  Docker starts it again; requests in flight are lost.
- A newer Blood may not build this code unchanged. The image pins 0.0.28 by checksum.
- TLS never runs inside the server: Caddy does it, in and out.
- Do not put money or personal data you cannot afford to lose behind it without your own review.

## What runs

`deploy/compose.yaml` starts these on one machine:

| Service | Does |
|---|---|
| `init` | makes the database password and `TOKEN_SECRET` on the first start, then exits |
| `db` | Postgres 17, on a private network with no published port |
| `migrate` | applies `migrations/`, then exits; `app` waits for it |
| `app` | the server, as an unprivileged user with a read-only file system |
| `caddy` | TLS in front of the server, the only published ports |
| `egress` | adds TLS to outgoing calls; refuses every host that is not listed, except for files (below) |
| `gate` | lets `egress` fetch a file from any public host, and from nothing private |
| `relay` | only when a mail provider is set: Postfix, hands mail to it over TLS with your login |
| `mailpit` | only with `COMPOSE_PROFILES=dev`: a developer's mailbox that sends nothing |
| `backup` | one `pg_dump` a day, the newest 14 daily and 14 manual dumps kept |

`app` is on internal networks only: it cannot reach the internet except through `egress` and, for
mail, `relay`.

## Start

You need x86-64 Linux (a CPU from about 2009 or later), Docker, and Compose 2.27.2 or newer. The
build downloads Blood and its packages from GitHub. The healthchecks use `start_interval`, which
needs Docker Engine 25 or newer.

```sh
deploy/start.sh          # or: deploy/start.sh <store handle>
```

It builds, starts, waits until every service is healthy and, the first time, creates the store
(default `demo`) and prints a publishable key once. Then:

```sh
docker compose -f deploy/compose.yaml cp caddy:/data/caddy/pki/authorities/local/root.crt .
curl --cacert root.crt -H "Authorization: Bearer pk_..." https://localhost:8443/v1/store
```

On `localhost`, Caddy signs its own certificate, which is why `curl` is told to trust
`root.crt`. The `docker compose` commands from here on run in `deploy/`; the `deploy/*.sh` scripts
are written as run from the repository root (they work from anywhere).

More keys (each printed once; only the hash is stored):

```sh
docker compose run --rm --no-deps app keys create demo --kind secret
```

### On a real domain

Point the domain at the machine, open ports 80 and 443, and put this in `deploy/.env`:

```sh
SITE_ADDRESS=shop.example.com
PUBLIC_URL=https://shop.example.com
BIND=0.0.0.0
HTTP_PORT=80
HTTPS_PORT=443
```

Caddy then gets a public certificate by itself. This has only been tried on `localhost`.

## On your own machine, up to a signed-in customer

No step needs a person or a mail provider: mail goes to Mailpit, a mailbox on your machine that
sends nothing and has an HTTP API. You need what "Start" names, `git`, `curl` and `sed`, and the
ports 8181, 8443 and 8025 free. Run all blocks from the folder of step 1.

1. Get the code (use the address you got it from).

   ```sh
   git clone https://github.com/mattstyles333/blood-shop.git
   cd blood-shop
   ```

2. Turn the developer's mailbox on.

   ```sh
   cat > deploy/.env <<'EOF'
   COMPOSE_PROFILES=dev
   MAIL_MODE=smtp
   MAIL_FROM=shop@example.test
   SMTP_HOST=mailpit
   SMTP_PORT=1025
   EOF
   ```

   It answers nothing. When port 8025 is taken, add `MAILPIT_PORT=8026` (any free one) and use
   that number for 8025 in steps 6 and 7.

3. Start. The first time builds the server and takes many minutes.

   ```sh
   deploy/start.sh demo
   ```

   It ends with the lines `created demo store_...`, `Publishable key for demo (shown once):`, the
   key, and a table in which every service is `healthy`. It exits 0.

4. Make one key of each kind and keep them in a file only you can read.

   ```sh
   (umask 077
   for kind in publishable secret; do
       key=$(docker compose -f deploy/compose.yaml run --rm --no-deps -T app keys create demo --kind $kind)
       case $kind in publishable) echo "PK=$key" ;; *) echo "SK=$key" ;; esac
   done > keys.env)
   docker compose -f deploy/compose.yaml run --rm --no-deps -T app keys list demo
   ```

   `keys list` answers a header and one line per key: ID, kind, name, last four characters, scopes,
   created, used (`never`), revoked (`-`). `keys.env` holds `PK=pk_...` and `SK=sk_...`.

5. Trust the certificate Caddy made for `localhost`, then call the shop with both keys.

   ```sh
   . ./keys.env
   docker compose -f deploy/compose.yaml cp caddy:/data/caddy/pki/authorities/local/root.crt .
   curl -sS --cacert root.crt -H "Authorization: Bearer $PK" https://localhost:8443/v1/store
   curl -sS --cacert root.crt -H "Authorization: Bearer $SK" https://localhost:8443/v1/admin/settings
   ```

   Each `curl` answers a JSON object: the store as a shopper sees it, then its settings.

6. Ask for a sign-in code and read it from the mailbox.

   ```sh
   . ./keys.env
   curl -sS --cacert root.crt https://localhost:8443/v1/auth/codes \
     -H "Authorization: Bearer $PK" -H 'Content-Type: application/json' \
     -d '{"email":"sam@example.test"}'
   echo
   curl -sS 'http://127.0.0.1:8025/view/latest.txt?query=to:sam@example.test'
   ```

   The first answers `{"request_id":"sir_...",...}`; the code is not in it. The second answers the
   mail as text, with the 6-digit code on a line of its own.

7. Sign in with the code. The account is made on the first time.

   ```sh
   . ./keys.env
   CODE=$(curl -sS 'http://127.0.0.1:8025/view/latest.txt?query=to:sam@example.test' |
       tr -d '\r' | sed -n 's/^ *\([0-9]\{6\}\) *$/\1/p' | head -n 1)
   TOKEN=$(curl -sS --cacert root.crt https://localhost:8443/v1/auth/sessions \
     -H "Authorization: Bearer $PK" -H 'Content-Type: application/json' \
     -d "{\"email\":\"sam@example.test\",\"code\":\"$CODE\"}" |
       sed -n 's/.*"token":"\(cust_[^"]*\)".*/\1/p')
   echo "CUSTOMER_TOKEN=$TOKEN" >> keys.env
   curl -sS --cacert root.crt https://localhost:8443/v1/me \
     -H "Authorization: Bearer $PK" -H "Customer-Token: $TOKEN"
   ```

   It answers the signed-in person, with `"email":"sam@example.test"`.

The mailbox is also a page: <http://127.0.0.1:8025>. Its API is described at
<https://mailpit.axllent.org/docs/api-v1/>. It is published on `127.0.0.1` only, whatever `BIND`
says, because whoever reads it can sign in as anyone; do not use it where others have an account
on the machine. The server logs a `warn` line `dev_mail` when it starts so, and does not start with
`PAYMENTS_MODE=live` or `PAYMENTS_LIVE=true`. To leave it, take the five lines out of `deploy/.env`
and run `deploy/upgrade.sh`.

To throw the whole trial away, database included:

```sh
docker compose -f deploy/compose.yaml down -v
rm keys.env root.crt
```

## Admin console

The server serves a small console at `/admin`: orders, quotes, companies, a list and a form for every
other admin resource, and the checkup. Sign in with a code sent by mail (see Staff
below), or with a secret key (`sk_…`); the session or key stays in that browser tab and every call is
the public `/v1/admin` API. Owners and managers also get the Staff and Keys pages. The image builds it from `packages/admin/` (Blood, compiled to `.wasm`) and `admin/`. For a local build run
`tools/admin.sh` before `blood build`, and do not commit what it writes into `src/built/admin_file.blood`.

## Staff

People sign in as themselves, with a code sent by mail; there are no passwords. Make the
first owner on the server, then invite the others through the API or the console:

```sh
app staff add owner@example.com                 # --store demo with several stores
```

`POST /v1/admin/sign_in/code` with the address, then `POST /v1/admin/sign_in` with the code, answers
a token (`st_…`) that works wherever a secret key does, for what the role allows: a viewer reads;
staff also change the shop's things; a manager and an owner also change settings, keys, staff,
webhooks, storefronts and markets. A session ends after 12 hours without use, after 30 days, on
sign-out, or at once when the person is disabled. `staff add` also lets a locked-out owner back in.

`GET /v1/admin/audit` answers who changed what: every admin write that succeeded, by the person or
key, with the names of the fields sent and never their values. Filter by `actor`, `subject`, `since`
and `until`.

A return answers `worth` (its units' share of what was charged) and `refunded`. Once it is
received, `orders.refund {return_id}` pays the difference; `amount` beside it says less.
The received return that brings back the last of everything sent also answers `delivery`: the delivery
charge not yet refunded. `delivery: true` beside `return_id` adds it.

## Stores and keys

A secret key made with `--scopes` holds only those: add `manage` for one that changes settings,
keys, staff, webhooks, storefronts or markets. Keys that could write before `manage` existed hold it.

In `deploy/`; `app` below stands for `docker compose run --rm --no-deps app`.

```sh
app store list                                  # handle, ID, created
app keys list demo                              # never a key, only its last four characters
app keys create demo --kind secret
app keys revoke demo key_...                    # the ID from keys list
```

A revoked key is refused by every server from its next request on; a request already under way
finishes. Revoking the last secret key is allowed: the reply says so and how to make another. A
revoked key stays in the list. `used` is noted to the minute.

**By API.** An installation key manages the stores of an installation and nothing inside them.
It is made by command, shown once, and takes the place of a secret key on
`/v1/admin/installation` and `/v1/admin/stores` only:

```sh
app keys create --installation --name provisioning   # prints ik_...
app keys list --installation
app keys revoke --installation ikey_...
```

```sh
curl -s -X POST "$SHOP/v1/admin/stores" -H "Authorization: Bearer $IK" -H 'Content-Type: application/json' \
  -d '{"handle":"demo","name":"Demo shop","timezone":"Europe/London","owner_email":"sam@example.com"}'
```

The reply holds the store, its owner and its first secret key, shown only there. With it,
`POST /v1/admin/keys` makes the publishable key and everything else is the store's own API.
`POST /v1/admin/stores/{store}/close` refuses the store's keys and staff sessions until
`/reopen`; nothing is deleted.

**After loading a shop** (a seed, a migration from another system, a big import), run
`psql "$DATABASE_URL" -c ANALYZE`. Until PostgreSQL has statistics for the new rows, which
autovacuum gathers only some time later, the price-sorted product list can take over 10 s and
answer 503.

**Moving customers and their orders in.** An import file takes, beside the catalogue:

```json
{"put":"customers","key":"sam@example.com","body":{"first_name":"Sam","marketing_consent":{"given":true,"at":"2025-03-01T10:00:00Z"},"company":{"name":"Reed Opticians","role":"admin"}}}
{"put":"past_orders","key":"magento/100004512","body":{"email":"sam@example.com","placed_at":"2025-02-01T09:30:00Z","currency":"GBP","total":3000,"lines":[{"sku":"TEE-M","title":"Cotton tee","quantity":2,"total":3000}]}}
```

No mail is sent. Consent is left alone when the shopper has chosen since `at`. A past order is
read in `me.orders?past=true` and on the customer in admin, never in the ledger, stock or
reports; `orders.reorder` fills a cart with the lines whose SKU can still be bought.

## Upgrade

```sh
git pull
deploy/upgrade.sh
```

It takes a backup, builds, runs `migrate` while the old server keeps serving, and only then
replaces the server (a few seconds without answers). If the build or a migration fails, the server
that runs is not replaced. Each migration file is its own transaction, so a failed one leaves the
files before it applied, and the message names it.

Both `start.sh` and `upgrade.sh` exit 0 when everything is healthy, and 3 when the server is
serving the wanted version but another service is unhealthy: they name it and what its check said.
1 means the server is not as wanted: not started, a failed migration, or rolled back.

When the new server does not become healthy, `upgrade.sh` puts the image it replaced back by
itself, says so and exits with status 1. Migrations already applied stay applied. When the server
was already unhealthy before the upgrade, the only earlier image may be older than that one: then
it changes nothing more and prints the command for you to decide.

**One upgrade that brings `0022` and `0029` together** goes in this order, with the old server
serving until step 3:

1. `0022_catalog_speed.sql`: **catalogue writes answer 503**: products, variants, imports, and so do
   new reviews, new members of a collection and changes to the store's settings, which refer to
   these tables. Reads, carts, orders and stock go on. Allow about 15 to 50 seconds per 10,000
   products, by how busy the host is. It gives up when a catalogue write that was under way does not
   finish within 5 seconds.
2. `0029_price_settle_later.sql`: product lists and price writes wait, for about 4 s on 20,000
   products with 50 price books; one that waits longer than 3 s answers 503. It gives up after 5 s
   of waiting. `0039_price_store_keys.sql` then needs a moment with no transaction open on the
   stores, and requests wait for it meanwhile; it gives up after 5 s too.
3. The new server replaces the old one and works every "from" price out again, which on a large shop
   takes many minutes.

When a migration gives up, nothing of that file is changed: run the upgrade again, at a quieter
moment.

**While `0029`'s prices are worked out**, lists show the price from before the upgrade. Archiving or
deleting a list, or changing its dates, audience or market, makes the products of that market not
yet done read as unpriced in lists until they are.

**After a rollback** over `0029`, the release before works out the products still waiting, which for
a large shop takes as long as the upgrade did or longer; meanwhile lists show the price from before.
A list change there has the same effect as above. Two things that release cannot do, because only
the newer one reads the mark they leave, both until you upgrade again: what a price write of more
than 2,000 products changes is not worked out, and neither is a changed market currency or a newly
published configurator over that many, whose products wait, unpriced; and if the newer release had
finished its prices, archiving or ending a list that prices more than 2,000 products leaves those
products unpriced in lists. The first price list `PUT` after a rollback can run for minutes, while
other price and product writes get 503.

Rolling back over `0022` alone touches no prices.

If you write the catalogue by SQL, lock the products first, in ID order (`select … for no key
update`), then write their variants; a bulk update that does not can deadlock with a product `PUT`.

**Do not upgrade with `docker compose up --build`:** Compose stops the running server before it
migrates. `start.sh` refuses to run while the server is up for this reason.

To go back to the version before, while its database schema still fits:

```sh
docker tag bloodshop:previous bloodshop:local && docker compose up -d --wait
```

This does not undo a migration. If the old version cannot run on the new schema, restore the
backup `upgrade.sh` took. **Restoring loses everything written since that dump, orders included.**

## Back up

`backup` writes `shop-<UTC time>.dump` when the newest is a day old. A dump you ask for, and the
one `upgrade.sh` takes, is `manual-<UTC time>.dump`. The newest 14 of each kind are kept. It turns
unhealthy when there has been no daily dump for 26 hours.

The first daily dump is written before the store exists: run `backup.sh now` after the first start.

```sh
docker compose exec backup sh /backup.sh now     # one now
docker compose exec backup ls -l /backups

# copy them off the volume
docker compose cp backup:/backups/. ./backups && chmod -R go-rwx ./backups
# keep these somewhere safe, once
docker compose cp app:/run/shop/. ./secrets && chmod -R go-rwx ./secrets
```

The copies hold customer data and secrets; the `chmod` keeps other users of the machine out.
The dumps are on the same disk as the database: **copy them to another machine yourself**.
The dumps do not hold the secrets. Without the old `TOKEN_SECRET`, every cart and order token
already given out stops working.

## Restore

**A restore replaces the database: everything written since the dump was taken is lost, orders
included.** Payments taken since then still exist at the payment provider.

```sh
deploy/restore.sh shop-20260101T000000Z.dump     # a dump in the backup volume
deploy/restore.sh /path/to/shop-....dump         # or a file, also on a new machine
```

It stops the server, loads the dump into a new empty database and, only when that worked, puts it
in place of the old one and starts again. When the dump cannot be read, the old database is
untouched and the server stays stopped: `docker compose up -d --wait`.

On a new machine, run `deploy/start.sh` first, then restore. To keep old tokens working, put the
saved secret in `deploy/.env` as `TOKEN_SECRET=...` and run `docker compose up -d --wait`.

## When it stops

- A crash: Docker restarts the server at once. In a test on `localhost` under load, a killed
  server answered again within 2 seconds, and Caddy answered 502 until then. Repeated crashes
  make Docker wait longer each time, up to a minute.
- `docker compose stop app` lets requests in flight finish (up to 30 seconds).
- `docker kill` and `docker stop` count as your own stop: Docker does not restart after them.
- A server that hangs without exiting shows as `unhealthy`; Docker does not restart it.

The server sends no alerts of its own. Point an outside checker (any uptime monitor, every few
minutes) at two addresses, neither needing a key, and have it tell you when one is not 200:

- `https://<your address>/readyz`: 200 when the database is reachable.
- `https://<your address>/readyz/work`: 200 `{"status":"ok"}`, or 503 with what is late, for
  example `{"status":"late","late":["mail","payments"]}`. The answer is kept for 30 seconds.

Late means owed and not done, over all stores of the server:

- `mail`: a customer mail not sent 15 minutes after it was queued (four retries fit in that), or
  given up in the last 24 hours. A store that sends nothing (`MAIL_MODE=log`, no receiver of its
  own) owes none. An address the receiving server refuses for good (`RCPT TO` answered 5.1.x or
  5.2.1, or not a usable address) is not counted. Any other refusal at `RCPT TO`, or a mail
  receiver's 400 or 422, counts only once three different addresses have had one. The checkup's
  `late_mail` counts all of these.
- `webhooks`: a delivery to an active endpoint overdue by 30 minutes, or given up in the last 24
  hours. Disabled endpoints, `webhooks: false` and `WEBHOOKS_ENABLED=false` owe none.
- `payments`: money taken with no order, or not yet written to its order, or a refund, capture or
  release the provider has not answered, each for 15 minutes. A refund the provider has accepted
  and still calls pending is not late.
- `jobs`: the job runner has not gone round for 5 minutes, a live payment has waited 15 minutes for
  the payments runner, or a claimed import, export, bulk or planned change was dropped 15 minutes
  ago.

Mail and webhooks given up stay late for 24 hours. `GET /v1/admin/checkup` with a store's key
says how many and since when (`late_mail`, `late_webhooks`, `late_payments`).

Watch `docker compose ps` too.

Logs: `docker compose logs app`, JSON lines without request bodies or tokens, 5 files of 10 MB.

## A store's own sender and switches

A store sends with the server's `MAIL_*` settings until it sets its own with a key that has
`manage`. Until then its mail comes from the server's `MAIL_FROM` under the store's name, with its
contact address for replies; it never takes another store's sender.

```sh
curl -s -X PUT "$SHOP/v1/admin/sending" -H "Authorization: Bearer $SK" -H 'Content-Type: application/json' \
  -d '{"from":"orders@shop.example.com","webhook_url":"https://mail.example.com/in","webhook_secret":"..."}'
curl -s -X POST "$SHOP/v1/admin/sending/test" -H "Authorization: Bearer $SK" -H 'Content-Type: application/json' \
  -d '{"to":"you@example.com"}'
```

A store's receiver is called as `MAIL_WEBHOOK_URL` is, signed with its own secret, over HTTPS on a
public address, and it sends even where the server has `MAIL_MODE=log`. With Docker Compose its
host must also be in `EGRESS_HOSTS`. A store has no SMTP setting of its own. `webhooks: false`
stops calls to the store's endpoints; a server with `WEBHOOKS_ENABLED=false` calls none whatever
the store says. `GET /v1/admin/checkup` names what is missing.

Releases before this one know none of these settings: after a rollback to one, every store sends
with the server's. Likewise they know no store's own payment keys, so payments taken with those are
settled at the provider.

## Outgoing calls

`egress` listens on `egress:3128`, inside the stack only. It takes plain HTTP and calls a listed
host over HTTPS on port 443:

- by path: `http://egress:3128/api.stripe.com/v1/...`
- or as an HTTP proxy would be used: the host in the `Host` header.

Anything else gets 403. List hosts in `deploy/.env`, separated by spaces, then
`docker compose up -d`:

```sh
EGRESS_HOSTS=api.stripe.com merchant.revolut.com sandbox-merchant.revolut.com api.ideal-postcodes.co.uk api.service.hmrc.gov.uk ec.europa.eu hooks.example.com
```

Setting `EGRESS_HOSTS` replaces the default, so keep the payment hosts in it.

### Files from an address

An agent with a secret key may name a file by its address (`file.url` of an MCP tool) instead of
sending it. That host cannot be listed beforehand, so these calls take a second port,
`http://egress:3129/<host>/<path>`:

- `GET` only, https on port 443 only, at most 5 MB and 20 seconds; up to three redirects, each checked anew.
- `egress` makes and checks TLS through a tunnel of `gate` (Squid). `gate` looks the name up itself
  and refuses it when any of its addresses is private, local or reserved. Nothing else can reach
  `gate`.
- `EGRESS_HOSTS` does not apply here and is not widened by it: payments, webhooks, mail and tax
  checks go through port 3128 and reach listed hosts only.

The refused addresses are in `deploy/gate/squid.conf`. To switch these fetches off, stop `gate`:
the caller is then told to send the file itself. After changing `deploy/gate/`, run
`docker compose build gate` and `docker compose up -d --force-recreate gate`.

## A store's own payment keys

The settings under Revolut and Stripe below are what every store of the installation uses until it
sets its own, by API or in the console:

| Call | What it does |
|---|---|
| `PUT /v1/admin/payment_providers/{stripe or revolut}` | `public_key`, `secret_key`, `webhook_secret`, `mode` (`test` or `live`), `methods`, and for Revolut `card_form` (`widget` or `field`; never set, it follows `REVOLUT_CARD_FORM`). What is left out is kept. `capture` (`automatic` or `later`) and `capture_when_sent` may be sent alone, without keys: [payment-adapters.md](payment-adapters.md#holding-money-and-taking-it-later). |
| `GET /v1/admin/payment_providers` | Where each provider's settings come from, the last four characters of the secrets and when they were set. |
| `POST /v1/admin/payment_providers/{provider}/check` | Asks the provider for a list of one payment, which proves the secret key and charges nothing. |
| `DELETE /v1/admin/payment_providers/{provider}` | Back to the installation's settings. |
| `POST`, `GET /v1/admin/wallet_domains` | The hosts registered for Apple Pay, and what the provider says of each. |

- A store with any account of its own uses only its own accounts, not the installation's keys.
- The webhook at the provider points at the same `/v1/webhooks/{provider}` of this server.
- A payment already under way, a payment session, and their refunds, keep the keys they began
  with. Do not revoke old keys at the provider until those are over. A basket whose session was
  opened on the old keys gets a new one on the new keys the next time it asks. If the old key is
  already revoked (401 or 403), that session ends as `unreadable` (event
  `payment.session_unreadable`, listed by `GET /v1/admin/payment_sessions`): check at the
  provider whether it took money.
- Live needs `PAYMENTS_MODE=live`. Going live, and any change on a server in that mode, needs the
  owner or a secret key with the scope `payments`. On such a server a store that sets test keys
  takes test money: its orders are confirmed and nothing is paid.
- While the test provider is the only way to pay, `GET /v1/admin/checkup` says `test_payments_only`:
  orders can be placed and no money is taken. It stops a sale (`ready: false`) except on a server
  with `PAYMENTS_MODE=sandbox`, where it is a warning.
- `PAYMENTS_MODE=off` stops new payments of every store, with its own keys or not. In `sandbox`
  a store's live keys take nothing new. Payments under way are still read and refunded.
- Secrets are stored encrypted under `TOKEN_SECRET`. If that changes, a store with its own keys
  offers no online payment until it sets them again, and payments it began with the old ones can
  no longer be read or refunded here: settle those at the provider.
- A release from before these settings uses the installation's keys for every payment. Rolling
  back to one leaves payments begun on a store's own keys to be settled at the provider.

## Address search in the checkout

Off until a store chooses a provider. Each store sets its own, by API or in the console:

| Call | What it does |
|---|---|
| `PUT /v1/admin/address_provider` | `provider` (`ideal_postcodes`, `test` or `none`), `key`, `daily_cap` (500 at first), `countries`. What is left out is kept. |
| `GET /v1/admin/address_provider` | The setting, the last four characters of the key and the addresses picked today. |
| `POST /v1/admin/address_provider/check` | Asks the provider whether the key can be used. Costs no lookup. |

- The page calls `GET /v1/addresses?q=&country=` and `GET /v1/addresses/{id}` with a publishable
  key, and a `Customer-Token` or `cart_id` with that basket's `Cart-Token`. `GET /v1/store` names
  the countries in `address_search`.
- A picked address is what the provider charges for. The daily cap (UTC day) bounds it; after it,
  or when the provider does not answer within 2 s, the answers are empty and the shopper types.
- `ideal_postcodes` has not been tried with a real key yet. `test` answers invented addresses in
  GB, IE, DE and FR: never set it on a shop that sells.
- The stack reaches the provider through `egress`. If you set `EGRESS_HOSTS` yourself, add
  `api.ideal-postcodes.co.uk`.
- What a shopper types is not stored or logged by this server; it is sent to the provider.

## Revolut

Cards on Revolut's own checkout page and, with a public key, Apple Pay, Google Pay, Revolut Pay and
card fields in your page. Set `REVOLUT_SECRET_KEY`, `REVOLUT_WEBHOOK_SECRET`
and `PAYMENTS_MODE=sandbox`, and add a webhook in the Revolut Business account with the address
`https://<your address>/v1/webhooks/revolut` and the events `ORDER_COMPLETED`, `ORDER_AUTHORISED`,
`ORDER_CANCELLED`, `ORDER_FAILED`, `ORDER_PAYMENT_DECLINED`, `ORDER_PAYMENT_FAILED`, `DISPUTE_ACTION_REQUIRED`,
`DISPUTE_UNDER_REVIEW`, `DISPUTE_WON` and `DISPUTE_LOST`. New orders
are then paid with Revolut; the test provider is no longer offered. With `PAYMENTS_MODE=off` no new
Revolut payment is made, and open ones are still read, cancelled and refunded at the live address.

**Disputes (chargebacks).** The payment on the order is marked (`orders.get` with a secret key:
`payments[].dispute`) and the event `payment.disputed` is sent at each change. Answer it in Revolut
Business, within its deadline. Nothing is booked: a lost dispute takes the money back at Revolut
while the order here still reads paid, so do not also refund it. No dispute has been tried against
a Revolut account.

**Wallets and card fields.** Also set `REVOLUT_PUBLIC_KEY`. The cart and the order then list
`apple_pay`, `google_pay`, `revolut_pay`, `card` (fields) and `page`, `payment_setup` says what the
browser loads, and the browser part is `sdk/src/pay/revolut.ts`, served at `/pay-revolut.js`. On the hosted
checkout with `card_form: widget` the card is taken on Revolut's page (the button redirects): Revolut's
embedded checkout hands back no promise live, so it is taken out again before it orders anything.
It asks for an order as soon as it draws, so it cannot draw a card form on a basket. For card inputs
in your page use `field` with the React checkout; the classic hosted checkout draws none. A page of
your own
that has a content policy must allow these origins (read from Revolut's script, which documents no
list: try them with a report-only policy first; in sandbox the first is
`sandbox-merchant.revolut.com`):

- `script-src`: `https://merchant.revolut.com https://applepay.cdn-apple.com https://pay.google.com`
- `frame-src`: `https://merchant.revolut.com https://merchant-redirect.revolut.com https://checkout.revolut.com https://pay.google.com`
- `connect-src`: `https://merchant.revolut.com https://assets.revolut.com https://pay.google.com https://google.com https://www.google.com`

**A card field under our Pay button.** `REVOLUT_CARD_FORM=field` (`widget`, the default, keeps the
embedded checkout); a store with its own keys may choose for itself with `card_form`. The page then asks `payment_sessions.create` for a Revolut order before there
is a shop order, draws Revolut's card field with its token, and `carts.checkout` binds that order
to the new one (`docs/payment-adapters.md`). Leave it at `widget` until your checkout page does
that and the walk below has passed. Money Revolut takes in such an order while no shop order stands
for it is recorded, announced as `payment.unordered`, listed by
`GET /v1/admin/payment_sessions` and given back by `POST /v1/admin/payment_sessions/{id}/refund`.

**Apple Pay** needs every site that shows the button to serve Revolut's domain file and to be
registered. Download [the file](https://assets.revolut.com/api-docs/merchant-api/files/apple-developer-merchantid-domain-association),
set `REVOLUT_APPLE_PAY_FILE` to its text, and this server serves it at
`/.well-known/apple-developer-merchantid-domain-association`. A shop on another site serves the
same file at the same path. Then, for each host, `bloodshop payments register-domain <host>`
(`sh shop.sh payments register-domain <host>` if your `shop.sh` passes commands on). `bloodshop
doctor <store>` reads the file at each of the storefront's addresses and says which do not serve
it. Revolut's sandbox has no Apple Pay.

What has been run against a live account (December 2026): orders created, read and cancelled, and
Revolut's script drawing the card field and the Revolut Pay button. Nothing has been paid, captured,
refunded or disputed, and no webhook has arrived; the rest rests on a stand-in
(`examples/payment-stand-in`). Seen live:

- `metadata`, `capture_mode` or `redirect_url` sent as `null` answers 500.
- `redirect_url` may not be an IP address or `localhost`: a checkout on such an address cannot be
  paid live.
- `Idempotency-Key` on creating an order is ignored.
- An order past `expire_pending_after` reads `pending` without `token` and `checkout_url`, and
  `failed` some time later.
- Cancelling a cancelled order answers 200. An amount of 0 or 1p is accepted.

Work through this list with a sandbox account before going live, and the last five with a live one:

- [ ] A card payment is paid: the shopper is sent back and the order reads paid.
- [ ] A test card that is declined, then a good one on the same page: one paid payment.
- [ ] The webhook arrives and is answered 204 (the account's webhook log shows it).
- [ ] The page is closed before paying and opened again later from the order: it can still be paid.
- [ ] An order left unpaid past its due time can no longer be paid on the Revolut page.
- [ ] A part refund, then the rest: both show as done here and in the account.
- [ ] A refund that the card refuses shows as failed here.
- [ ] A cancelled order cannot be paid from an old link.
- [ ] Hosted checkout, "Check and pay": the card field (`field`, React checkout) draws there, its amount equals the
  total on the page (it is drawn before any order exists), and one press of its "Pay" places one
  order and pays it.
- [ ] The same: a declined card, then a good one without leaving the step; Back from 3-D Secure; a
  discount or delivery changed before pressing charges the new total or asks again.
- [ ] The same: which of its own wallets it shows there, and that each gives a paid order with the
  address typed here.
- [ ] An order paid later from its mail link can be paid.
- [ ] Revolut Pay, on a computer and on a phone that leaves the page and comes back.
- [ ] Google Pay with a test card: the sheet's total follows the address and delivery chosen, a
  destination you do not ship to is refused in the sheet, and the paid order has the full address.
- [ ] No content policy refusals in the browser's console.
- [ ] Apple Pay on a real iPhone: as for Google Pay, on each registered host.
- [ ] Google Pay on a real Android phone.
- [ ] 3-D Secure on a real card, on a real phone.
- [ ] The shopper's bank statement shows a name they know.
- [ ] A real payment of a small amount, and its refund, arrive in the bank account.

**Before `REVOLUT_CARD_FORM=field`**, ten minutes with a sandbox account (Apple Pay: a live one
and a real iPhone). Revolut's test cards are listed in its "Test in the Sandbox environment" page.

- [ ] Card, paid: the field draws in the page under our Pay button; one press gives one order, paid,
  and one completed order in Revolut Business for the same sum.
- [ ] Card, declined: a declined test card shows Revolut's reason, the order waits; a good card then
  pays that same order. Revolut Business shows one completed order.
- [ ] Card, 3-D Secure asked: the challenge opens; passed gives a paid order; closed or failed
  leaves the order waiting and it can be paid again.
- [ ] A discount code added after the field was drawn: the field is drawn again and the new total
  is what Revolut takes.
- [ ] Revolut Pay: its button replaces ours; paid on a computer, and on a phone that leaves the page
  and comes back.
- [ ] Apple Pay (live, real iPhone): the sheet's total is the order's, one paid order.
- [ ] Google Pay: the same, with a test card.
- [ ] The webhook log in Revolut Business shows 204 for each.


## Stripe

Cards on Stripe's own checkout page and, with a publishable key, Apple Pay, Google Pay, Link and
card fields in your page. Set `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` and
`PAYMENTS_MODE=sandbox` (test keys) or `live` (live keys). In the Stripe dashboard add a webhook
with the address `https://<your address>/v1/webhooks/stripe` and the events
`payment_intent.succeeded`, `payment_intent.processing`, `payment_intent.payment_failed`,
`payment_intent.canceled`, `payment_intent.amount_capturable_updated` (needed before `capture` is
set to `later`: it tells of held money), `checkout.session.completed`, `checkout.session.expired`,
`refund.updated`, `refund.failed`, `charge.dispute.created`, `charge.dispute.updated` and
`charge.dispute.closed`. With `REVOLUT_SECRET_KEY` set as well, new payments go to Revolut.

**Amounts** go as Stripe counts them and are never rounded. Stripe is not offered below its
smallest charge for the currency (30p, 50 US or euro cents), in BHD, JOD, KWD, OMR or TND for a
sum whose last decimal is not 0, or in IQD and LYD at all. A charge that Stripe converts must also
reach the smallest of your account's currency. Store credit leaves either nothing to pay or at least
the same smallest charge of the currency, whoever takes the card.

**Wallets and card fields.** `STRIPE_PUBLISHABLE_KEY` offers them. The server has Stripe's adapter
at `/pay-stripe.js`; the hosted checkout draws Stripe's Payment Element on "Check and pay" with the
amount before any payment exists, and places the order when the shopper presses.

**Apple Pay and Google Pay** need each site that shows the button registered with Stripe:
`bloodshop payments register-domain <host>`. `bloodshop doctor <store>` says which sites Stripe
does not show as active. No file is needed.

**Disputes** are marked and announced as for Revolut; answer them in the Stripe dashboard.

The adapter has been run only against a stand-in written from Stripe's documentation
(`examples/payment-stand-in`). Work through this with test keys before going live:

- [ ] A card payment is paid on Stripe's page: the shopper is sent back and the order reads paid.
- [ ] A declined test card, then a good one on the same page: one paid payment.
- [ ] The webhook arrives and is answered 204.
- [ ] An order left unpaid past its due time can no longer be paid on the Stripe page.
- [ ] A part refund, then the rest; then a test card whose refund fails afterwards.
- [ ] A test card that opens a dispute marks the payment.
- [ ] A payment in a zero-decimal currency (JPY) takes the right amount.
- [ ] Hosted checkout, "Check and pay": the card fields show under the summary; one press of "Pay"
  places one order and pays it; unfilled fields place none.
- [ ] A declined card there, then a good one without leaving the step: one paid payment.
- [ ] 3-D Secure there: passed, failed, and left with Back.
- [ ] A test card that redirects: the shopper returns to the order, or to the pay step if refused.
- [ ] With Stripe's script blocked, the same "Pay" leads to Stripe's page.
- [ ] With a live key, a real phone: Apple Pay on a registered domain.
## Private data

The server deletes old personal data by itself, every hour and on every shop:

- Shoppers' files, private answers and saved prescriptions whose time is up (`docs/kit.md`).
- Baskets not changed for 30 days, with their lines, answers and files. A basket stays while it is
  an order's or a quote's, waits for a company's approval, or has a card payment that may still pay
  or holds money (give that back under `payment_sessions`). The report of baskets left keeps their
  counts, without the person.
- Sign-ins of customers and staff, 30 days after they expired.

The checkup says `old_data_kept` when this has not run for two days. `bloodshop purge` still deletes
the files, private answers and saved prescriptions at once.

## Uploads, downloads and memory

Uploads being received or waiting for a worker hold at most 48 MB together, three full ones, and
two for one client. All other bodies over 16 KB have 16 MB of their own, 4 MB of it for one client;
smaller ones are not counted, and 1024 connections of them make 16 MB. One too many gets 503 with
`Retry-After`. A body without a `Content-Length` counts as the largest its route takes. A request
must arrive within 3 minutes and pause no longer than 30 seconds; the slowest line that gets 15 MB
through in that time is about 0.7 Mbit/s; Caddy refuses a body over 16 MiB.

Downloads of files are sent in pieces, under 32 MB for shoppers and 32 MB for staff, two for one
client address or signed-in shopper and 16 MB of them together, so only one file over 8 MB. A file
is counted, at its size, once the key or session and the file are checked. One not taken whole within 5 minutes is cut off. A download takes no body.

A database connection keeps its buffers at the largest they have been, so a worker closes its
connections after a request that moved more than 1 MB; the next one opens them again.

No key is checked before a body is counted, so someone who holds several addresses
can fill a budget: other uploads, other bodies over 16 KB (staff writes and large webhooks among
them) then get 503 until theirs end, a few minutes at most. Requests with small bodies
or none are not affected, and a download needs a good key or session to count. The server is also not told when a connection
drops in the middle of a body: its share is freed when the next request takes its place, or after
3 minutes.

A client is the last address in `X-Forwarded-For`, an IPv6 one as its /64, believed only with
`BEHIND_PROXY=1`. Set it only when nothing but the proxy can reach the app's port, as in
`compose.yaml`. Another proxy in front of Caddy needs Caddy's `trusted_proxies`, or all shoppers
count as one address: with Cloudflare in front, for one, they share 20 sign-in code mails an hour. Add `trusted_proxies_strict` beside it: Caddy then reads `X-Forwarded-For`
from the right and takes the first address that is not a trusted proxy. Without it Caddy reads from
the left, where a client can write anything. In both cases `compose.yaml`'s Caddyfile
then sends the one address Caddy believes (`header_up X-Forwarded-For {client_ip}`). Keep that line in a Caddyfile of your own: the app reads
the first `X-Forwarded-For` line, so a proxy that adds a second one lets the client choose. A port
after the address is dropped; everything without a readable address counts as one client.

With `BEHIND_PROXY=0` no limit per client address works: those on uploads, other bodies and
downloads, and `kit.within` on `kit.Ctx.client()`. Only a secret key's `Shopper-Address` and the
download limit per signed-in shopper remain. The server logs a `warn` line when it starts so.

The limits on uploads, downloads and other bodies are counted by the proxy's address even for a
secret key with `Shopper-Address`: they apply before the key is checked. A shop's server that passes
files through for many shoppers sends two at a time, fetches two at a time (one for files over
8 MB) and retries on 503, or better lets the browser upload with the publishable key and the cart's
token.

One 15 MB upload costs about 80 MB while it is handled. Measured with the image's
`MALLOC_MMAP_THRESHOLD_=1048576` and 8 workers under a 512 MB limit: 40 uploads at once peaked at
171 MB, and with every budget full at once and 960 small bodies held, at 350 MB.
Without that variable the app passes the limit and is killed.

## Settings

Put them in `deploy/.env` (not in git), then run `docker compose up -d --wait`.

The stack:

| Variable | Default | Meaning |
|---|---|---|
| `BIND` | `127.0.0.1` | address the two ports are published on |
| `HTTP_PORT` | `8181` | published port that redirects to HTTPS (to port 443) |
| `HTTPS_PORT` | `8443` | published HTTPS port |
| `SITE_ADDRESS` | `localhost` | the name Caddy gets a certificate for |
| `EGRESS_HOSTS` | `api.stripe.com merchant.revolut.com sandbox-merchant.revolut.com api.ideal-postcodes.co.uk api.service.hmrc.gov.uk ec.europa.eu` | hosts `egress` may call |
| `APP_MEMORY` | `512m` | memory limit of the server |
| `DB_MEMORY` | `1g` | memory limit of Postgres |
| `IMAGE` | `bloodshop:local` | name of the image built and run |
| `COMPOSE_PROFILES` | | `mail` runs the relay (see "Mail"); `dev` runs the developer's mailbox |
| `MAILPIT_PORT` | `8025` | where the developer's mailbox is published, on `127.0.0.1` only |
| `RELAY_HOST`, `RELAY_PORT` | , `587` | your mail provider; `465` for TLS from the first byte |
| `RELAY_USER`, `RELAY_PASSWORD` | | your login there; only `relay` gets the password |
| `RELAY_IMAGE` | `bloodshop-relay:local` | name of the relay image built and run |
| `GATE_IMAGE` | `bloodshop-gate:local` | name of the `gate` image built and run |

The server:

| Variable | Default | Meaning |
|---|---|---|
| `TOKEN_SECRET` | made on first start | signs cart, order and quote tokens; 32 characters or more, or the server does not start |
| `CODE_MAILS_AN_HOUR` | `5` | sign-in codes one address may be sent in an hour; one client may have four times as many. Raise it on a demo server that many people try from one place |
| `WORKERS` | `8` | request threads, each with up to 2 database connections; the job threads and webhook senders add up to 6 threads of the same |
| `BEHIND_PROXY` | `0` | `1` when only the proxy reaches the port: its `X-Forwarded-For` names the client |
| `STATEMENT_TIMEOUT_MS` | `10000` | longest database statement |
| `LOCK_TIMEOUT_MS` | `3000` | longest wait for a lock |
| `IDLE_TX_TIMEOUT_MS` | `30000` | longest idle transaction |
| `PUBLIC_URL` | `https://localhost:8443` | the address customers reach the server at |
| `WEBHOOKS_ENABLED` | `false` | queue and send webhooks; each receiving host must be in `EGRESS_HOSTS` |
| `TEST_CLOCK_ENABLED` | `false` | for demos and local use (`start.sh --demo` puts `true` in `deploy/.env`): a test shop's time may be moved on (`POST /v1/admin/test_clock/advance`); never with live payments; the database role needs to be a superuser or hold `SET` on `session_replication_role` |
| `TAX_CHECK_VIES_URL` | `https://ec.europa.eu/taxation_customs/vies/rest-api` | where EU and XI tax IDs are checked; its host must be in `EGRESS_HOSTS`, and the address passes the same check as a webhook's |
| `TAX_CHECK_HMRC_URL` | `https://api.service.hmrc.gov.uk` | where GB tax IDs are checked, likewise |
| `TAX_CHECK_HMRC_CLIENT_ID`, `TAX_CHECK_HMRC_CLIENT_SECRET` | | the application you registered on HMRC's developer hub for "Check a UK VAT number" 2.0; without them GB numbers stay `unknown`. Not yet tried with the real service, nor is VIES |
| `PAYMENTS_LIVE` | `false` | read only to refuse the development mail server with live money; `PAYMENTS_MODE` decides what is offered |
| `PAYMENTS_MODE` | `off` | `off` offers no real provider, `sandbox` or `live` does (see "Revolut" and "Stripe") |
| `STRIPE_SECRET_KEY` | | your Stripe secret or restricted key; `sandbox` takes only a test key, `live` only a live one |
| `STRIPE_PUBLISHABLE_KEY` | | your Stripe publishable key; with it wallets and card fields are offered |
| `STRIPE_WEBHOOK_SECRET` | | the signing secret of your Stripe webhook; without it every webhook is refused |
| `REVOLUT_SECRET_KEY` | | your Revolut Merchant API secret key |
| `REVOLUT_PUBLIC_KEY` | | your Revolut Merchant API public key; with it wallets and card fields are offered |
| `REVOLUT_APPLE_PAY_FILE` | | the text of Apple Pay's domain file (see "Revolut") |
| `REVOLUT_WEBHOOK_SECRET` | | the signing secret of your Revolut webhook; without it every webhook is refused |
| `MAIL_MODE` | `log` | `log` sends nothing; `smtp` or `webhook` send (see Mail) |
| `MAIL_FROM` | | the address mail comes from; needed to send |
| `SMTP_HOST`, `SMTP_PORT` | `relay`, `25` | where the server hands mail, for `smtp` |
| `MAIL_WEBHOOK_URL`, `MAIL_WEBHOOK_SECRET` | | your mailer and a secret of 16 characters or more, for `webhook` |

A webhook delivery that has waited three days is given up (`failed`); `GET
/v1/admin/webhooks/{id}` counts these as `expired`. The events themselves stay: the receiver
reads what it missed from `GET /v1/admin/events`. After repairing a receiver, `PUT` its endpoint
again to send at once.

Set by the stack, not by you: `DATABASE_URL` (built from the made password), `PORT` (8080),
`MIGRATIONS_DIR`, `WEBHOOK_PROXY`, `FETCH_PROXY`, `MAIL_WEBHOOK_PROXY`, `STRIPE_API_BASE` and `REVOLUT_API_BASE` (through `egress`). The database
password is made once and is not a setting.

## Invoices and credit notes

Off until you set them: `PUT /v1/admin/settings` with `invoices` (`enabled`, `issue`, `prefix`,
`credit_prefix`, `seller`, `note`, `terms`). `seller.name` and `seller.address` are needed to
switch them on. An order confirmed before that gets no document by itself; `POST
/v1/admin/orders/{id}/documents` issues it. A document never changes: a refund adds a credit note. "Paid by" is printed when the invoice is
for the whole order and was paid in full when it was issued.

Each order lists its `documents`. `GET /v1/orders/{id}/documents/{document}` gives a PDF, or a
page to print with `Accept: text/html`, to whoever may read the order. Both are in the order's
language (`en`, `fr`, `de`). The PDF uses the built-in Helvetica faces, which hold Western European
letters: most Central European letters lose their marks (`Łódź` is written `Lódz`); letters it
cannot reduce (Vietnamese `ạ`, Greek, Cyrillic, Chinese) become `?` and the PDF says so. A currency
whose sign it lacks is written with its code. The print page shows every letter.

What a seller normally has to have on an invoice (a summary, not tax advice: check yours with an
accountant):

| | UK, registered for VAT | EU |
|---|---|---|
| Your settings | name, address, `vat_number`; a limited company also its `registration_number` and registered office | name, address, `vat_number`; often the registration number, and in some countries legal form, capital or register court (put them in `note`) |
| The buyer | name and address | name and address; their VAT number when they account for the tax, with a sentence saying so (not written by the server) |
| On the document | unique number, date, date of supply, what was sold, quantity, net price, VAT rate and amount, total | the same; some countries also want payment terms and late-payment charges (`terms`) |

A business not registered for VAT sets no `vat_number` and no tax rates.

## Mail

As installed (`MAIL_MODE=log`) no mail leaves: a sign-in code reaches nobody, and every queued
mail is marked `skipped`, so switching sending on later mails no backlog. Set one of:

- `smtp`: through the stack's `relay` to your provider (below).
- `webhook`: the server posts each mail as JSON (`id`, `kind`, `store_id`, `locale`, `from`,
  `from_name`, `reply_to`, `to`, `subject`, `text`, `html`) to `MAIL_WEBHOOK_URL` through
  `egress`, so its host must be in `EGRESS_HOSTS`. It is signed like a webhook:
  `Bloodshop-Signature: t=<seconds>,v1=<HMAC-SHA256 of "t.body" with MAIL_WEBHOOK_SECRET>`.
  Answer 2xx when the mail is yours, 400 or 422 for one you will never take; anything else is
  tried again. `id` is the same for every attempt: send each `id` once. The body of a sign-in
  mail holds its code: do not log bodies.

Set up SPF, DKIM and DMARC for the domain of `MAIL_FROM` at your provider or mailer.

### First real mail, with Amazon SES

1. In SES, verify your domain as an identity; add the three DKIM `CNAME` records it shows to DNS.
2. SPF: set a "custom MAIL FROM" subdomain in SES and add its `MX` and `TXT` (`v=spf1 include:amazonses.com ~all`).
3. DMARC: add `TXT` at `_dmarc.<domain>`: `v=DMARC1; p=none; rua=mailto:<you>`.
4. Make SMTP credentials in SES (they are not your AWS keys).
5. In `deploy/.env` (then `chmod 600 deploy/.env`; `start.sh` and `upgrade.sh` do it too):

   ```
   MAIL_MODE=smtp
   MAIL_FROM=<a mailbox you read, on that domain>
   COMPOSE_PROFILES=mail
   RELAY_HOST=email-smtp.<region>.amazonaws.com
   RELAY_USER=...
   RELAY_PASSWORD='...'
   ```

6. **Ask SES for production access now.** Until you have it, SES delivers only to addresses and
   domains you verified, "your own address" too.
7. Run `deploy/start.sh`, or `deploy/upgrade.sh` when the shop is already running.
8. Test with your publishable key (`pk_...`, printed by `start.sh`) and your shop's address:

   ```
   curl -sS https://<your shop>/v1/auth/codes \
     -H 'Authorization: Bearer pk_...' -H 'Content-Type: application/json' \
     -d '{"email":"success@simulator.amazonses.com"}'
   ```

   On `localhost`, add `--cacert root.crt` (copied out as under "First start" above).
   Then the same with your own address, verified in SES if you are still in test mode.
9. `docker compose logs relay` shows `status=sent` and `Verified TLS connection`.

The simulator (also `bounce@simulator.amazonses.com`) reaches no person. Never test with a
customer's address.

### The relay

`COMPOSE_PROFILES=mail` in `deploy/.env` is the one switch: with it every `docker compose` command
handles the relay. Without `RELAY_HOST` the relay is off and does nothing. To remove it, take the
switch and `RELAY_HOST` out, set `MAIL_MODE` to something else (or `SMTP_HOST` to your own server)
and run `deploy/upgrade.sh`. It takes mail only from the server, on a network the two
share (not from the host), and sends only over TLS 1.2 or newer with a certificate that is valid
for `RELAY_HOST`. There is no plain-text fallback. To use a relay of your own instead, set
`SMTP_HOST`: the server speaks plain SMTP, so it must be on a private network you control.

To run `deploy/relay.sh` without Compose, set `RELAY_NETWORK` to the IPv4 network it takes mail
from (such as `10.0.0.0/16`): it then listens on its own address, and every host of that network
may send. Keep port 25 unreachable from outside it. With Compose leave it unset.

- **`sent` means the relay took the mail,** not that the provider did. Mail held in the relay is
  not checked again: it goes out as it was written.
- **A refusal loses nothing.** Whatever the provider refuses, and whatever fails (certificate, TLS,
  password, an unverified `MAIL_FROM`), the mail waits in the relay's queue (the `mailqueue`
  volume) for three days. A sign-in mail is deleted after 10 minutes, as its code is dead by then.
- **Watch it.** `docker compose ps` shows the relay `unhealthy` while a mail has waited more than
  5 minutes, and for an hour after a sign-in mail was dropped unsent (a recipient the provider says
  does not exist does not count for either; `upgrade.sh` exits 3 while the relay is unhealthy). The
  hour is forgotten when the relay is restarted, which `upgrade.sh` does. Read the queue and the reason, repair, and send again:

  ```
  docker compose exec relay postqueue -p    # what waits, and why
  docker compose exec relay postqueue -f    # send it all now
  docker compose exec relay postsuper -d <queue ID>    # drop one mail
  ```

  A mail the provider will never take keeps the relay `unhealthy` for up to three days: drop it
  with its queue ID, the first column of `postqueue -p`.

- **A refusal is not bounced at once** (Postfix `soft_bounce`). After three days the relay gives
  the mail up and sends a report (reason and headers, not the text) to `MAIL_FROM`; if the report
  cannot be sent either, the only trace is the relay's log. A bounce after the provider accepted
  goes wherever the provider sends it (SES: forwarded to `MAIL_FROM` by default). Read that
  mailbox. Staff see `sent` in all these cases.
- Its log names every recipient, and its queue holds mail that a privacy erasure does not reach.

### Why a mail waits

`GET /v1/admin/messages` shows `last_error` for each mail. A sign-in mail has no row: the server's
log line for it carries the same code as `error`. With the stack's relay, the server talks to the
relay only: what the provider says is in the relay's queue (above).

| `last_error` | What it means and what to do |
|---|---|
| `dns` | The name in `SMTP_HOST` does not resolve. Check the spelling and your DNS. |
| `connect` | No connection to the mail server, or it broke. Is the relay running, and the port right? |
| `greeting` | It answered but did not greet as a mail server. Check `SMTP_HOST` and `SMTP_PORT`. |
| `ehlo` | It refused the hello. Read its log for the reason. |
| `no_smtputf8` | An address has letters outside ASCII and the server cannot carry them. Use an ASCII `MAIL_FROM`, or a relay and provider with `SMTPUTF8`. |
| `mail_from` | It refused your sender. Verify `MAIL_FROM` with your provider. |
| `rcpt_to` | It refused the recipient. A `failed` mail: the address does not exist or takes no mail. A `queued` one: usually the server is not allowed to relay; check its settings. |
| `data`, `final_reply` | It refused the message itself. Read its log for the reason (size, content, limits). |
| `timeout` | It did not answer in time. It is tried again; if it goes on, check the server and the network. |
| `bad_mail_from` | `MAIL_FROM` is not a usable address. Correct it in `deploy/.env`. |
| `bad_recipient` | The recipient's address is not one mail can be sent to. Correct it with the customer. |
| `webhook_url` | `MAIL_WEBHOOK_URL` is not a URL. |
| `webhook_unreachable` | Your mailer did not answer. Is it up, and its host in `EGRESS_HOSTS`? |
| `webhook_<number>` | Your mailer answered with this HTTP status. 400 and 422 end the mail; others are retried. |
| `no_storefront` | The store has no storefront to take the name and links from. Add one. |
| `no_facts` | This version cannot write that kind of mail. Upgrade. |
| `stale` | Not sent: no longer true, or no longer for that person. Nothing to do. |
| `mail_off` | `MAIL_MODE=log`: nothing is sent, and this mail never will be. |
| `given_up` | Tried too often without an end. Read the server's log. |
| `interrupted` | Being sent now, or the server stopped during the attempt. It is tried again. |

The server looks up `SMTP_HOST` outside the 5 s limit of a sign-in mail: Blood's lookup takes no
deadline, so the system resolver's applies (by default 5 s, two attempts for each name server).
For `relay`, Docker answers the name itself. With `WORKERS=1` a sign-in mail waiting for a name
server that is down makes the whole server wait.

A sign-in mail is sent during the request, with 5 seconds for the receiver; at most half of
`WORKERS` wait at once and further requests are told to try again. It is never stored or retried:
the person asks again. All other mail waits in an outbox and is retried with growing pauses for
three days, then `failed`: `GET /v1/admin/messages?status=failed`. Only a receiver that says the
recipient does not exist or takes no mail (`5.1.1`, `5.1.2`, `5.1.3`, `5.1.6`, `5.1.10`, `5.2.1`
at `RCPT TO`) makes a mail `failed` at once; anything else is retried, and shows as `queued` with
`last_error`. A mail whose receiver took it
but whose answer was lost goes twice, with the same `Message-ID`. A mail that is no longer true
when its turn comes (a withdrawn invite) is `skipped`.

`bloodshop mails <folder>` writes an example of every mail in every language, to look at.
`POST /v1/admin/mail_previews` renders one for your own data without sending it.

Opening hours are your own words. A mail in the store's language shows them as written; a mail in
another language shows their translation, and leaves them out when there is none. Translate them
like other texts: `resource` `storefront`, the storefront's code as `key`, field `contact.hours`.

## What you still do yourself

- Copy backups and the secrets off the machine.
- Watch that the services are healthy and the disk is not full.
- Update the base images (their digests are pinned in `deploy/`) and the machine.

`configure::cheapest` in a release build (measured once, 2026-12): under 1 ms on a 24 KB configurator document and 35-39 ms on a 41 KB one.

## Logo, fonts and a storefront's addresses

A shop's logo and web fonts are files it uploads (`POST /v1/admin/assets`: JPEG, PNG, WebP, or WOFF2
up to 300 KB); put the reply's `url` in `brand.logo.url`, `brand.font.url` or `brand.font_head.url`.
They are served from `PUBLIC_URL`, on hosted pages and in mails.

`brand.dark` takes the same colour names, all optional, for visitors who ask for dark pages; mails
stay light. A colour too weak to read is shaded, and the reply's `warnings` say which.

A storefront's `urls` list only the shop's own pages, since sign-in links may lead to each of them.
Never add a CDN or another host there to load a file: upload it.

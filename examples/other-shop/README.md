# A shop that runs on something else

One plain page that sells through BloodShop: [`index.html`](index.html) loads `/cart.js`, shows the
basket and has one button. It needs no other script. Checkout, payment and the order page are
BloodShop's.

## Try it

You need PostgreSQL and a server built with its browser files: run `tools/engine.sh`, then
`blood build shop.main -o bloodshop` ([docs/setup.md](../../docs/setup.md)). A build without that step
has no `/cart.js`. From the repository's folder:

```sh
export DATABASE_URL=postgres://user:password@127.0.0.1:5432/bloodshop
export TOKEN_SECRET=$(openssl rand -hex 32)
export PUBLIC_URL=http://127.0.0.1:8080    # where the browser reaches the server: checkout lives there
./bloodshop migrate
PORT=8080 ./bloodshop serve &
mkdir -p /tmp/other-shop
examples/other-shop/seed.sh ./bloodshop "$PUBLIC_URL" http://127.0.0.1:8000 > /tmp/other-shop/index.html
python3 -m http.server 8000 --bind 127.0.0.1 --directory /tmp/other-shop
```

Open <http://127.0.0.1:8000>. Payment is by the test provider, offered while `PAYMENTS_MODE` is `off`
(the default). `seed.sh` makes a new store: to run it again, give another handle as the fourth argument.

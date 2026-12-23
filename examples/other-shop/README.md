# A shop that runs on something else

One plain page that sells through BloodShop: [`index.html`](index.html) loads `/cart.js`, shows the
basket and has one button. It needs no other script. Checkout, payment and the order page are
BloodShop's.

Try it with the test payment provider (offered while `PAYMENTS_MODE` is `off`, the default), a server
on port 8080 and the page on port 8000:

```sh
mkdir -p /tmp/other-shop
DATABASE_URL=… examples/other-shop/seed.sh ./bloodshop http://127.0.0.1:8080 http://127.0.0.1:8000 > /tmp/other-shop/index.html
python3 -m http.server 8000 --bind 127.0.0.1 --directory /tmp/other-shop
```

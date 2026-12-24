// Sign-in by emailed code, then the person's orders. The basket learns who it is through
// `shop.cart.signed_in`.
import { start, make, call } from "./demo.js";

const $ = (id) => document.getElementById(id);
const note = $("note");
const say = (text) => (note.textContent = text);
const loaded = start();
let request;

async function orders(token) {
  const { data } = await call("/v1/me/orders", { headers: { "Customer-Token": token } });
  $("orders").replaceChildren(
    ...(data.length ? data.map((o) => make("li", `Order ${o.number}: ${o.status.replaceAll("_", " ")}`)) : [make("li", "No orders yet.")]),
  );
  $("signin").hidden = true;
  $("account").hidden = false;
}

const submit = (id, send) =>
  ($(id).onsubmit = (event) => {
    event.preventDefault();
    say("");
    send(Object.fromEntries(new FormData($(id)))).catch((error) => say(error.message));
  });

if (loaded) {
  submit("ask", async ({ email }) => {
    const { request_id } = await call("/v1/auth/codes", { body: { email } });
    request = { email, request_id };
    $("enter").hidden = false;
    $("code").focus();
    say("Look for the code in your email.");
  });
  submit("enter", async ({ code }) => {
    const reply = await call("/v1/auth/sessions", { body: { ...request, code } });
    await window.shop.cart.signed_in(reply);
    await orders(reply.token);
  });
  $("out").onclick = () => {
    window.shop.cart.signed_out();
    location.reload();
  };
  loaded.then(() => {
    const token = window.shop?.cart.customer();
    if (token) orders(token).catch((error) =>
      // Only an ended session is forgotten; a dropped network keeps the sign-in.
      error.status === 401 ? window.shop.cart.signed_out() : say(error.message),
    );
  });
}

/**
 * `<bloodshop-order>`: the order the page's address names, as the shop's mails link it
 * (`/orders/<id>#token=…`), or as `?order=<id>`; else the one this browser placed last.
 */
import { saved } from "../../../../sdk/src/cart/net.ts";
import { useParts } from "../ui/context.ts";
import { OrderPage, useWords } from "../ui/index.ts";
import type { Config } from "./app.tsx";

/** Read when the element is put on the page. */
export function named(config: Config): { id: string; token?: string } | null {
  const query = new URLSearchParams(location.search);
  // An order's id has nothing to decode.
  const id = config.order || query.get("order") || query.get("open") || /\/orders\/([\w-]+)\/?$/.exec(location.pathname)?.[1];
  if (!id) return null;
  const token = config.orderToken || new URLSearchParams(location.hash.slice(1)).get("token");
  return { id, ...(token && { token }) };
}

export function OrderElement({ config }: { config: Config }) {
  const say = useWords();
  const { Notice } = useParts();
  const kept = saved(config.key);
  const placed = kept.get("placed");
  const paying = kept.get("paying");
  // A basket filled since does not hide the order placed before it.
  const order = config.named ?? (placed && !paying ? { id: placed } : null);
  if (say.ready && !order && !paying)
    return (
      <div className="bsc-order">
        <Notice tone="bad" title={say("ck.nolink")}>
          <p>{say("ck.nolink.msg")}</p>
          <Back to={config.continueUrl} />
        </Notice>
      </div>
    );
  return (
    <>
      <OrderPage {...(order && { order })} />
      <p className="bsc-keep">
        <Back to={config.continueUrl} />
      </p>
    </>
  );
}

function Back({ to }: { to: string }) {
  const say = useWords();
  return (
    <a className="bsc-link" href={to || "/"}>
      {say("empty.keep")}
    </a>
  );
}

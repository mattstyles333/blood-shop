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
  const id = config.order || query.get("order") || query.get("open") || /\/orders\/([^/]+)\/?$/.exec(location.pathname)?.[1];
  if (!id) return null;
  const token = config.orderToken || new URLSearchParams(location.hash.slice(1)).get("token");
  return { id: decodeURIComponent(id), ...(token && { token }) };
}

export function OrderElement({ config }: { config: Config }) {
  const say = useWords();
  const { Notice } = useParts();
  const order = config.named;
  const kept = saved(config.key);
  if (say.ready && !order && !kept.get("placed") && !kept.get("paying"))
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

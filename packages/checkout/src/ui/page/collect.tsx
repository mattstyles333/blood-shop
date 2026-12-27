/**
 * Delivery or collection, and where to collect. The server says which ways there are and why one is
 * closed (`cart.fulfilment`); this only draws them and asks for the other one.
 */
import { useEffect, useState } from "react";
import { useCart, useCheckout } from "../../react/index.ts";
import type { ShippingOption } from "../../core/types.ts";
import { useParts } from "../context.ts";
import { days, useWords } from "../words.ts";

/** The first in the list on a tie. None without a price. */
function lowest(options: ShippingOption[]) {
  let best: ShippingOption | undefined;
  for (const each of options) if (each.amount && (!best?.amount || each.amount.amount < best.amount.amount)) best = each;
  return best;
}

/**
 * The way of delivery the page takes by itself: the cheapest that comes to the shopper. One they
 * collect only where the shop sends nothing.
 */
export function cheapest(options: ShippingOption[], ships: boolean) {
  const sent = options.filter((each) => each.kind !== "collect");
  return lowest(ships || sent.length ? sent : options);
}

export function useWay() {
  const { cart, saving } = useCart();
  const { shippingOptions, chooseShipping } = useCheckout();
  /** Pressed and not yet answered: the page turns at once, so that no address is saved after it. */
  const [wanted, setWanted] = useState<"ship" | "collect" | null>(null);
  const kinds = cart?.fulfilment ?? [];
  const ships = kinds.some((each) => each.kind === "ship");
  const places = shippingOptions.filter((each) => each.kind === "collect");
  const selected = shippingOptions.find((each) => each.selected);
  const collecting = wanted ? wanted === "collect" : selected ? selected.kind === "collect" : !ships && kinds.length > 0;
  useEffect(() => {
    if (wanted && !saving) setWanted(null);
  }, [wanted, saving]);
  const turn = (to: "ship" | "collect") => {
    if ((to === "collect") === collecting) return;
    const place = lowest(places) ?? places[0];
    if (to === "collect" && !place) return;
    setWanted(to);
    // "" goes back to sending: the typed address is then saved again.
    chooseShipping(to === "collect" ? place!.code : "");
  };
  return { kinds, ships, places, collecting, turn, choose: chooseShipping };
}

export function Way({ way, onCollect }: { way: ReturnType<typeof useWay>; onCollect(): void }) {
  const say = useWords();
  const { Choice, Money, Notice } = useParts();
  const { kinds, places, collecting } = way;
  const both = kinds.length > 1;
  const shown = collecting && places.length > 0;
  return (
    <>
      {both && (
        <Choice
          legend={say("delivery")}
          value={collecting ? "collect" : "ship"}
          onChange={(to) => {
            if (to === "collect") onCollect();
            way.turn(to as "ship" | "collect");
          }}
          options={kinds.map((each) => ({
            value: each.kind,
            label: say(each.kind === "collect" ? "ck.collect" : "ck.deliver"),
            detail: each.message ?? undefined,
            disabled: !each.available,
          }))}
        />
      )}
      {!both && kinds[0]?.message && <Notice tone="bad" title={kinds[0].message} />}
      {shown && (
        <Choice
          legend={say("collect.from")}
          value={places.find((each) => each.selected)?.code ?? null}
          onChange={way.choose}
          options={places.map((each) => ({
            value: each.code,
            label: each.place?.name ?? each.name,
            detail: (
              <>
                {each.place && <span>{addressLine(each.place.address)}</span>}
                {each.place?.hours && <span>{each.place.hours}</span>}
                {each.ready && <span>{say("collect.ready", { d: days(say, each.ready.from, each.ready.to) })}</span>}
                {each.place?.instructions && <span>{each.place.instructions}</span>}
              </>
            ),
            side: <Money value={each.amount ? (each.amount.amount === 0 ? say("free") : each.amount.display) : say("onreq")} />,
          }))}
        />
      )}
    </>
  );
}

export const addressLine = (at: { line1: string; line2?: string | null; city: string; postcode?: string | null }) => [at.line1, at.line2, [at.city, at.postcode].filter(Boolean).join(" ")].filter(Boolean).join(", ");

/** Wallet buttons, only those the device can pay with. The adapter draws them into our element. */
import { useCallback } from "react";
import { walletButton } from "../../core/adapters.ts";
import { useCart, useExpress } from "../../react/index.ts";
import { useWords } from "../words.ts";

export function Wallets() {
  const say = useWords();
  const express = useExpress();
  const { cart } = useCart();
  const { ref } = express;
  const place = useCallback(
    (element: HTMLDivElement | null) => {
      if (element) walletButton.colour = () => (getComputedStyle(element).getPropertyValue("--bsc-wallet").trim() === "#fff" ? "white" : "black");
      ref(element);
    },
    [ref],
  );
  // Room is kept from the first paint where the basket offers a wallet, and given back once if none can be drawn.
  const offered = cart?.payment_methods.some((each) => each.express) ?? false;
  return (
    <div className="bsc-wallets" data-state={express.state} hidden={!offered || express.state === "none"}>
      <div ref={place} className="bsc-wallet-row" />
      {express.message && (
        <p className="bsc-error" role="alert">
          {express.message}
        </p>
      )}
      <p className="bsc-or">{express.state === "ready" ? say("ck.wallet.or") : "\u00a0"}</p>
    </div>
  );
}

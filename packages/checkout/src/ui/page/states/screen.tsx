/** A page of one state: the shop's logo, what happened, and what to do now. Never empty. */
import type { ReactNode } from "react";
import { useStore } from "../../../react/index.ts";
import { useShell } from "../../shop.tsx";

export function Screen({ title, children }: { title: string; children?: ReactNode }) {
  const store = useStore();
  const logo = store?.brand.logo;
  const { head } = useShell();
  return (
    <div className="bsc-state">
      {head && (
        <header className="bsc-state-head">
          {logo ? <img className="bsc-logo" src={logo.url} alt={logo.alt || store.name} width={logo.width} height={logo.height} /> : <p className="bsc-logo">{store?.name}</p>}
        </header>
      )}
      <div className="bsc-state-body">
        <h1 tabIndex={-1} ref={focus}>
          {title}
        </h1>
        {children}
      </div>
    </div>
  );
}
/** One function for every draw, so that a later draw does not take the focus back. */
const focus = (element: HTMLElement | null) => element?.focus();

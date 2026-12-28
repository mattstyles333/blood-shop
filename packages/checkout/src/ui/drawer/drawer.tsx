/**
 * The basket, over the shop's own page: from the right, the whole screen on a phone. It opens by
 * itself when the host page adds something (`useCart().add`).
 */
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useCart, useCheckout, useConsent, useStore } from "../../react/index.ts";
import type { BasketLine, Cart, Line, Notice as CartNotice } from "../../core/types.ts";
import { useParts } from "../context.ts";
import { chosen, Picture } from "../parts/lines.tsx";
import { ShopNotes } from "../notes.tsx";
import { deliveryLine } from "../page/summary.tsx";
import { useShell } from "../shop.tsx";
import { useWords } from "../words.ts";

/** How long "Check out" waits for the shop to have every change. */
const PRESS_WAIT = 15_000;

type Discount = Cart["discounts"][number];

export interface BasketDrawerProps {
  /** Give both to open it from a basket button of your own. Left out, it keeps this itself. */
  open?: boolean;
  onOpenChange?(open: boolean): void;
  /** Where "Check out" goes. Default `/checkout`. */
  checkoutUrl?: string;
  /** Instead of going to `checkoutUrl`, e.g. a route of your own app. */
  onCheckout?(): void;
  /** Where a configured line is chosen again. Null or left out: no "Change lenses". */
  changeHref?(line: Line): string | null;
}

/** The codes the browser raises itself have no sentence from the server. */
const OWN: Record<string, string> = { busy_paying: "say.paying", quantity_range: "say.range", not_saved: "say.not.saved", order_placed: "say.placed", ask_again: "say.again", check_orders: "say.orders", sign_in: "say.sign.in", session_ended: "say.session" };

export function BasketDrawer({ open, onOpenChange, ...rest }: BasketDrawerProps) {
  const say = useWords();
  const { Sheet } = useParts();
  const { lines } = useCart();
  const [own, setOwn] = useState(false);
  const shown = open ?? own;
  const set = (next: boolean) => {
    setOwn(next);
    onOpenChange?.(next);
  };
  // A row the server has not answered yet, not seen before: the page has just added something.
  const seen = useRef(new Set<string>());
  useEffect(() => {
    const added = lines.filter((row) => !row.line && !seen.current.has(row.id));
    if (!added.length) return;
    for (const row of added) seen.current.add(row.id);
    set(true);
  }, [lines]);
  return (
    <Sheet open={shown} title={say("cart.h")} onClose={() => set(false)}>
      {shown && <Basket {...rest} close={() => set(false)} />}
    </Sheet>
  );
}

function Basket({ checkoutUrl = "/checkout", onCheckout, changeHref, close }: Omit<BasketDrawerProps, "open" | "onOpenChange"> & { close(): void }) {
  const say = useWords();
  const { Money, Notice, Wallets } = useParts();
  const cart = useCart();
  const { status } = useCheckout();
  const store = useStore();
  const { bottomInset, head, drawerWallets } = useShell();
  // A yes while it is open brings the buttons; one taken back counts from the next opening, as a
  // wallet's sheet may be up.
  const consent = useConsent();
  const [agreed, setAgreed] = useState(consent);
  useEffect(() => {
    if (consent) setAgreed(true);
  }, [consent]);
  const root = useRef<HTMLDivElement>(null);
  const { lines } = cart;
  const full = cart.cart;
  const logo = store?.brand.logo;
  const notices = cart.notices.filter((each) => each.place !== "code");
  const faults = Object.fromEntries(status.missing.filter((each) => each.lineId).map((each) => [each.lineId!, each.message]));
  const onRequest = lines.some((row) => row.line && !row.line.total);
  const amount = full?.total_is_partial || onRequest || !cart.totals ? null : ((cart.totals.due ?? cart.totals.total)?.display ?? null);
  const codes = full?.discounts.filter((each) => each.code) ?? [];
  const automatic = full?.discounts.filter((each) => each.source === "automatic") ?? [];

  // The button pressed goes with what it removed: focus stays in the panel.
  const stay = () => root.current?.closest("dialog")?.querySelector<HTMLElement>(".bsc-close")?.focus();
  const remove = (id: string) => {
    cart.remove(id);
    stay();
  };

  // Unsent changes live only in this page: leave once the server has them, and not if it refused one.
  const [going, setGoing] = useState<number | null>(null);
  const unplugged = useOffline();
  const offline = unplugged || cart.offline;
  // Something was added on the page beside this basket, and is not read yet: it is not said to be empty.
  const reading = status.step === "loading" || (!cart.amountsCurrent && !cart.saving && !offline);
  // A press while offline is answered at the button, spoken anew each time, and lets go of it.
  const [refused, setRefused] = useState(0);
  const refuse = () => {
    setGoing(null);
    setRefused((times) => times + 1);
  };
  useEffect(() => {
    if (going === null) return;
    if (offline) {
      refuse();
      // The shop may be back before the next try of its own.
      if (!unplugged) cart.refresh();
      return;
    }
    if (cart.saving || !cart.amountsCurrent) return;
    setGoing(null);
    if (notices.length > going) return;
    if (onCheckout) onCheckout();
    else location.assign(checkoutUrl);
  }, [going, offline, cart.saving, cart.amountsCurrent]);
  // A shop that takes the call and never answers does not hold the button either.
  useEffect(() => {
    if (going === null) return;
    const timer = setTimeout(refuse, PRESS_WAIT);
    return () => clearTimeout(timer);
  }, [going]);
  const well = !offline && !cart.saving && cart.amountsCurrent;
  useEffect(() => {
    if (well) setRefused(0);
  }, [well]);
  const down = (offline || refused > 0) && (
    <Notice key={refused} tone="bad" role={refused ? "alert" : "status"} title={say(unplugged ? "sync.offline.h" : "ck.down")}>
      <p>{say(unplugged ? "sync.offline" : "ck.down.msg")}</p>
    </Notice>
  );

  // A code is said once, with what it saves or why it does not, and Remove beside it.
  const code = (each: Discount) => (
    <p key={each.code} className={each.applied ? "bsc-saves" : "bsc-unsaved"}>
      <span>{each.applied ? (each.amount?.amount ? say("ck.saves", { code: each.code!, x: each.amount.display }) : `${each.code}: ${each.title}`) : each.message?.includes(each.code!) ? each.message : `${each.code}: ${each.message ?? ""}`}</span>
      <button type="button" className="bsc-link" onClick={() => (cart.removeCode(each.code!), stay())}>
        {say("remove")}
        <span className="bsc-sr"> {each.code}</span>
      </button>
    </p>
  );

  return (
    <div className="bsc-drawer" ref={root}>
      {head && <div className="bsc-drawer-logo">{logo ? <img className="bsc-logo" src={logo.url} alt={logo.alt || store!.name} width={logo.width} height={logo.height} /> : <p className="bsc-logo">{store?.name}</p>}</div>}
      {notices.length > 0 && (
        <div className="bsc-drawer-notices">
          {notices.map((each: CartNotice) => (
            <Notice key={`${each.place}${each.ref}${each.code}`} tone="bad" role="alert">
              <p>{each.message || say(OWN[each.code] ?? "broke.msg")}</p>
              <button type="button" className="bsc-x" aria-label={say("close")} onClick={() => cart.dismiss(each)}>
                ×
              </button>
            </Notice>
          ))}
        </div>
      )}
      {!lines.length ? (
        <div className="bsc-drawer-body" aria-busy={reading}>
          {offline && !full ? (
            down
          ) : reading ? (
            <div className="bsc-bone" />
          ) : (
            <>
              <p role="status">{say("empty.msg")}</p>
              <button type="button" className="bsc-button" onClick={close}>
                {say("empty.keep")}
              </button>
            </>
          )}
        </div>
      ) : (
        <>
          <div className="bsc-drawer-body">
            <ul className="bsc-rows" data-one={lines.length === 1 ? "" : undefined}>
              {lines.map((row) => (
                <Row key={row.id} row={row} one={lines.length === 1} fault={row.line ? faults[row.line.id] : undefined} href={row.line?.configuration ? (changeHref?.(row.line) ?? null) : null} onRemove={() => remove(row.id)} onFixed={stay} />
              ))}
            </ul>
            {onRequest && <p className="bsc-hint">{say("onreq.msg")}</p>}
            {automatic.map((each) =>
              !each.applied && each.min_subtotal && each.missing ? (
                <div key={each.title} className="bsc-away">
                  <p>{say("free.away", { x: each.missing.display })}</p>
                  <progress max={each.min_subtotal.amount} value={each.min_subtotal.amount - each.missing.amount} aria-label={say("free.progress")} />
                </div>
              ) : each.applied && each.amount && each.amount.amount !== 0 ? (
                <p key={each.title} className="bsc-offer">
                  {each.title} <Money value={each.amount.display} current={cart.amountsCurrent} />
                </p>
              ) : each.note ? (
                <p key={each.title} className="bsc-offer">
                  {each.note}
                </p>
              ) : null,
            )}
            {full?.notices.map((each) => (
              <p key={each.code} className="bsc-offer">
                {each.message}
              </p>
            ))}
            <div aria-live="polite">{codes.filter((each) => !each.applied).map(code)}</div>
            {(full?.gift_cards ?? []).map((each) => (
              <p key={each.id} className="bsc-code-on">
                <span>
                  {say("gift.card", { n: each.last4 })} {each.applied?.display}
                </span>
                <button type="button" className="bsc-link" onClick={() => (cart.removeGiftCard(each.id), stay())}>
                  {say("remove")}
                  <span className="bsc-sr"> {say("gift.card", { n: each.last4 })}</span>
                </button>
              </p>
            ))}
            <CodeField />
            {full?.credit?.available && full.credit.available.amount > 0 && (
              <label className="bsc-check">
                <input type="checkbox" checked={cart.useCredit} onChange={(event) => cart.setUseCredit(event.target.checked)} />
                <span>{say("credit.have", { x: full.credit.available.display })}</span>
              </label>
            )}
            <ShopNotes place="basket" />
          </div>
          <div className="bsc-drawer-foot" style={{ marginBottom: bottomInset || undefined }}>
            <div aria-live="polite">
              {codes.filter((each) => each.applied).map(code)}
              {full && <p className="bsc-when">{deliveryLine(full, say)}</p>}
            </div>
            {down}
            <button type="button" className="bsc-button" data-old={cart.amountsCurrent ? undefined : ""} aria-busy={going !== null} onClick={() => setGoing(notices.length)}>
              {amount ? say("ck.check.out", { x: amount }) : say("checkout")}
            </button>
            {(drawerWallets === "always" || (drawerWallets === "after_consent" && agreed)) && <Wallets />}
          </div>
        </>
      )}
    </div>
  );
}

/** The browser itself knows it has no network, before any call has failed. */
function useOffline(): boolean {
  const [off, setOff] = useState(() => !navigator.onLine);
  useEffect(() => {
    const look = () => setOff(!navigator.onLine);
    addEventListener("online", look);
    addEventListener("offline", look);
    return () => {
      removeEventListener("online", look);
      removeEventListener("offline", look);
    };
  }, []);
  return off;
}

function Row({ row, one, fault, href, onRemove, onFixed }: { row: BasketLine; one: boolean; fault: string | undefined; href: string | null; onRemove(): void; onFixed(): void }) {
  const say = useWords();
  const { Money, LineExtra } = useParts();
  const cart = useCart();
  const { set } = useCheckout();
  const line = row.line;
  const problems = line?.problems ?? [];
  const moved = problems.some((each) => each.code === "price_changed");
  const short = problems.some((each) => each.code === "out_of_stock");
  const most = line?.max_quantity ?? null;
  const was = line?.was?.unit && line.unit ? say("price.moved", { was: line.was.unit.display, now: line.unit.display }) : "";
  // A price that moved is said by its two amounts, not a second time by the server's sentence.
  const wrong = moved && was ? problems.find((each) => each.code !== "price_changed")?.message : (fault ?? problems[0]?.message);
  const named = <span className="bsc-sr"> {row.title}</span>;
  const image = line?.image;
  const photo = image?.url ?? row.image;
  const name = line?.title ?? row.title;
  // A product with one variant often names it as itself.
  const variant = line?.variant_title === name ? null : line?.variant_title;
  const summary = line?.configuration?.summary.length || !variant ? chosen(line) : "";
  return (
    <li data-bare={photo || !line ? undefined : ""}>
      {photo && <Picture src={photo} srcset={image?.srcset} sizes={one ? "(min-width:600px) 440px, 100vw" : "72px"} alt={image?.alt ?? ""} eager />}
      {/* Until the server answers, the photo it will most likely have keeps its room. */}
      {!photo && !line && <span className="bsc-picture bsc-bone" aria-hidden="true" />}
      <div className="bsc-row-name">
        {name ? (
          <p className="bsc-row-title">{name}</p>
        ) : (
          <p className="bsc-row-title bsc-row-unnamed">
            <span className="bsc-sr">{say("sync.saving")}</span>
            <span className="bsc-bone" aria-hidden="true" />
          </p>
        )}
        <Money value={line ? (line.total?.display ?? say("onreq")) : row.price} current={cart.amountsCurrent && !row.pending} />
      </div>
      <div className="bsc-row-more">
        {variant && <p>{variant}</p>}
        {summary && <p className="bsc-soft">{summary}</p>}
        {line && <LineExtra line={line} />}
        {line?.reference && <p className="bsc-soft">{line.reference}</p>}
        {was && <p className="bsc-warn">{was}</p>}
        {wrong && (
          <p className="bsc-error" role="alert">
            {wrong}
          </p>
        )}
        {moved && (
          <button type="button" className="bsc-fix" onClick={() => (void set({}), onFixed())}>
            {say("ck.price.keep")}
            {named}
          </button>
        )}
        {short && most !== null && most > 0 && most < row.quantity && (
          <button type="button" className="bsc-fix" onClick={() => (cart.setQuantity(row.id, most), onFixed())}>
            {say("ck.stock.take", { n: most })}
            {named}
          </button>
        )}
        {href && (
          <a className="bsc-link" href={href}>
            {say("ck.change.lenses")}
            <span className="bsc-sr">: {name}</span>
          </a>
        )}
        <div className="bsc-row-do">
          <div className="bsc-qty" role="group" aria-label={`${say("qty.n", { n: row.quantity })}, ${name}`}>
            <button type="button" aria-label={say("qty.less")} aria-disabled={row.quantity <= 1} onClick={() => row.quantity > 1 && cart.setQuantity(row.id, row.quantity - 1)}>
              −
            </button>
            <output>{row.quantity}</output>
            <button type="button" aria-label={say("qty.more")} aria-disabled={most !== null && row.quantity >= most} onClick={() => (most === null || row.quantity < most) && cart.setQuantity(row.id, row.quantity + 1)}>
              +
            </button>
          </div>
          <button type="button" className="bsc-link" onClick={onRemove}>
            {say("remove")}
            <span className="bsc-sr"> {name}</span>
          </button>
        </div>
      </div>
    </li>
  );
}

function CodeField() {
  const say = useWords();
  const { Field } = useParts();
  const { applyCode, cart } = useCart();
  const [typed, setTyped] = useState("");
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  // After a code is taken the field goes: focus to the button that brings it back.
  const add = useRef<HTMLButtonElement>(null);
  const taken = useRef(false);
  useEffect(() => {
    if (open || !taken.current) return;
    taken.current = false;
    add.current?.focus();
  }, [open]);
  // A refused code the basket holds is said once, at its own row with Remove.
  const listed = cart?.discounts.some((each) => !each.applied && each.code?.toUpperCase() === typed);
  // Once that code is taken off or starts to count, its refusal is over.
  const held = useRef(false);
  useEffect(() => {
    if (held.current && !listed) setError("");
    held.current = !!listed;
  }, [listed]);
  if (!open)
    return (
      <button ref={add} type="button" className="bsc-link bsc-code-add" onClick={() => setOpen(true)}>
        {say("ck.code.add")}
      </button>
    );
  const send = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const code = String(new FormData(event.currentTarget).get("code") ?? "").trim();
    if (!code || busy) return;
    setBusy(true);
    setTyped(code.toUpperCase());
    const result = await applyCode(code);
    setBusy(false);
    taken.current = result.ok;
    setOpen(!result.ok);
    setError(result.ok ? "" : (result.fields.code ?? result.message));
  };
  return (
    <form className="bsc-code" onSubmit={send} noValidate>
      <Field label={say("code.label")} name="code" autoFocus autoCapitalize="characters" autoComplete="off" spellCheck={false} error={(!listed && error) || undefined} />
      <button type="submit" className="bsc-quiet" aria-busy={busy}>
        {say("code.apply")}
      </button>
    </form>
  );
}

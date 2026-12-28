import { useEffect, useRef, useState, type ReactNode } from "react";
import { useCart } from "../../react/index.ts";
import type { BasketLine, Line } from "../../core/types.ts";
import { useParts } from "../context.ts";
import { useWords } from "../words.ts";
import { firstOpen, Lenses, unfinished } from "./lenses.tsx";

/** The product photo, or the first letter of its name where the shop has none. */
export function Picture({ src, srcset, sizes, alt, eager }: { src: string | null; srcset?: string | null | undefined; sizes?: string; alt: string; eager?: boolean }) {
  if (!src) return <span className="bsc-picture bsc-none" aria-hidden="true">{alt.slice(0, 1)}</span>;
  return <img className="bsc-picture" src={src} {...(srcset && { srcSet: srcset, sizes })} alt={alt} decoding="async" {...(eager ? { fetchPriority: "high" as const } : { loading: "lazy" as const })} />;
}

/** What was chosen, in one line: the configurator's own summary, else the variant's options. */
export function chosen(line: Line | null): string {
  if (!line) return "";
  const summary = line.configuration?.summary ?? [];
  const parts = summary.length ? summary.map((each) => each.value) : line.options.map((each) => each.value);
  return parts.filter(Boolean).join(", ");
}

export interface LineExtraProps {
  /** The server's line, of the basket or of an order: `sku`, `product.handle`, `answers`, `quantity`. */
  line: Line;
}

/**
 * A site's own words about one line, under what was chosen: in the drawer, the checkout and the
 * order page. Ours says nothing; give your own as `components.LineExtra`.
 */
export function LineExtra(_: LineExtraProps): ReactNode {
  return null;
}

export interface LinesProps {
  lines: BasketLine[];
  current: boolean;
  /** Offered at a line that stops the checkout. */
  onRemove?: (id: string) => void;
  /** Line ids that stop the checkout, with the server's sentence. */
  faults?: Record<string, string>;
  /** How many there are can be changed here, and a line removed. */
  edit?: boolean;
}

export function Lines({ lines, current, onRemove, faults = {}, edit = false }: LinesProps) {
  const say = useWords();
  const { Money, LineExtra } = useParts();
  const { setQuantity, remove, keepPrice, openLine, lineSaved } = useCart();
  // Kept when the sheet is closed, so that what was typed is there when it opens again.
  const [lenses, setLenses] = useState<{ line: string; at: string; open: boolean } | null>(null);
  const list = useRef<HTMLUListElement>(null);
  // The row and its button go: the list takes the focus, so that it is not lost.
  const take = (id: string) => {
    list.current?.focus();
    (onRemove ?? remove)(id);
  };
  // Its button may go with the save: once the sheet is gone the list takes the focus.
  const saved = useRef(false);
  useEffect(() => {
    if (lenses || !saved.current) return;
    saved.current = false;
    list.current?.focus();
  }, [lenses]);
  const finish = async (id: string, at: string) => {
    const line = await openLine(id);
    if (line) setLenses({ line, at, open: true });
  };
  const done = (line: string) => {
    saved.current = true;
    setLenses(null);
    void lineSaved(line);
  };
  return (
    <>
    <ul className="bsc-lines" ref={list} tabIndex={-1}>
      {lines.map((row) => {
        const line = row.line;
        const problems = line?.problems ?? [];
        const moved = problems.some((each) => each.code === "price_changed");
        const short = problems.some((each) => each.code === "out_of_stock");
        const most = line?.max_quantity ?? null;
        const fault = (line && faults[line.id]) || faults[row.id] || problems.find((each) => each.code !== "price_changed")?.message;
        const was = line?.was?.unit && line.unit ? say("price.moved", { was: line.was.unit.display, now: line.unit.display }) : "";
        const named = <span className="bsc-sr"> {row.title}</span>;
        return (
          <li key={row.id}>
            <Picture src={line?.image?.url ?? row.image} srcset={line?.image?.srcset} sizes="64px" alt="" />
            <div>
              <p className="bsc-title">
                {row.title}
                {!edit && row.quantity > 1 && <span> × {row.quantity}</span>}
              </p>
              {line?.reference && <p className="bsc-hint">{line.reference}</p>}
              <p className="bsc-hint">{chosen(line)}</p>
              {line && <LineExtra line={line} />}
              {was && <p className="bsc-warn">{was}</p>}
              {moved && !was && <p className="bsc-warn">{faults[line!.id] ?? problems[0]?.message}</p>}
              {fault && !moved && <p className="bsc-error">{fault}</p>}
              <div className="bsc-acts">
                {unfinished(line) && (
                  <button type="button" className="bsc-fix" onClick={() => void finish(row.id, firstOpen(line))}>
                    {say("ck.finish.lenses")}
                    {named}
                  </button>
                )}
                {moved && (
                  <button type="button" className="bsc-fix" onClick={() => void keepPrice(row.id)}>
                    {say("ck.price.keep")}
                    {named}
                  </button>
                )}
                {short && most !== null && most > 0 && most < row.quantity && (
                  <button type="button" className="bsc-fix" onClick={() => setQuantity(row.id, most)}>
                    {say("ck.stock.take", { n: most })}
                    {named}
                  </button>
                )}
                {edit && !(short && !most) && (row.quantity > 1 || most !== 1) && (
                  <span className="bsc-qty" role="group" aria-label={`${say("qty")}: ${row.title}`}>
                    <button type="button" aria-label={say("qty.less")} aria-disabled={row.quantity <= 1} onClick={() => row.quantity > 1 && setQuantity(row.id, row.quantity - 1)}>
                      −
                    </button>
                    <span aria-live="polite">{row.quantity}</span>
                    <button type="button" aria-label={say("qty.more")} aria-disabled={most !== null && row.quantity >= most} onClick={() => (most === null || row.quantity < most) && setQuantity(row.id, row.quantity + 1)}>
                      +
                    </button>
                  </span>
                )}
                {(edit || (fault && !moved)) && (
                  <button type="button" className="bsc-link" onClick={() => take(row.id)}>
                    {say("remove")}
                    {named}
                  </button>
                )}
              </div>
            </div>
            <Money value={line ? (line.total?.display ?? say("onreq")) : null} current={current && !row.pending} />
          </li>
        );
      })}
    </ul>
    {lenses && (
      <Lenses key={lenses.line} line={lenses.line} at={lenses.at} open={lenses.open} title={say("ck.finish.lenses")} onClose={() => setLenses((was) => was && { ...was, open: false })} onSaved={() => done(lenses.line)} />
    )}
    </>
  );
}

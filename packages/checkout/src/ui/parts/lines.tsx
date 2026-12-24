import type { BasketLine, Line } from "../../core/types.ts";
import { useParts } from "../context.ts";
import { useWords } from "../words.ts";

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

export interface LinesProps {
  lines: BasketLine[];
  current: boolean;
  /** Offered at a line that stops the checkout. */
  onRemove?: (id: string) => void;
  /** Line ids that stop the checkout, with the server's sentence. */
  faults?: Record<string, string>;
}

export function Lines({ lines, current, onRemove, faults = {} }: LinesProps) {
  const say = useWords();
  const { Money } = useParts();
  return (
    <ul className="bsc-lines">
      {lines.map((row) => {
        const line = row.line;
        const fault = (line && faults[line.id]) || faults[row.id];
        return (
          <li key={row.id}>
            <Picture src={line?.image?.url ?? row.image} srcset={line?.image?.srcset} sizes="64px" alt="" />
            <div>
              <p className="bsc-title">
                {row.title}
                {row.quantity > 1 && <span> × {row.quantity}</span>}
              </p>
              {line?.reference && <p className="bsc-hint">{line.reference}</p>}
              <p className="bsc-hint">{chosen(line)}</p>
              {line?.was?.unit && line.unit && <p className="bsc-warn">{say("price.moved", { was: line.was.unit.display, now: line.unit.display })}</p>}
              {fault && <p className="bsc-error">{fault}</p>}
              {fault && onRemove && (
                <button type="button" className="bsc-link" onClick={() => onRemove(row.id)}>
                  {say("remove")}
                </button>
              )}
            </div>
            <Money value={line ? (line.total?.display ?? say("onreq")) : null} current={current && !row.pending} />
          </li>
        );
      })}
    </ul>
  );
}

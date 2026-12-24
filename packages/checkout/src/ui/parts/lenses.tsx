/**
 * The shop's lens form on a basket line, in a sheet. The form is the server's own
 * (`<shop-configurator>`): it reads what was entered on the line, a prescription too, and saves to it.
 */
import { createElement, useEffect, useRef, useState } from "react";
import { useCart, useServer } from "../../react/index.ts";
import type { Line } from "../../core/types.ts";
import { useParts } from "../context.ts";
import { useWords } from "../words.ts";

/** Something of the lenses is still to be entered: it stops the checkout, or is asked for after paying. */
export function unfinished(line: Line | null): boolean {
  if (!line || line.free_gift) return false;
  if (line.problems.some((each) => each.code === "configuration_invalid")) return true;
  const form = line.configuration;
  return !!form && (!form.complete || form.confirm_pd.length > 0 || form.summary.some((each) => each.deferred));
}

/** The first step still to be answered: the form opens there. */
export function firstOpen(line: Line | null): string {
  const refused = line?.problems.find((each) => each.field?.startsWith("answers."))?.field?.split(".")[1];
  return refused ?? line?.configuration?.summary.find((each) => each.deferred)?.step ?? "";
}

let file: Promise<void> | null = null;
/** `configure.js` once per page; a page that has it already keeps its own. */
function load(url: string, key: string, market: string, locale: string): Promise<void> {
  if (customElements.get("shop-configurator")) return Promise.resolve();
  return (file ??= new Promise<void>((done, failed) => {
    const script = document.createElement("script");
    script.type = "module";
    script.src = `${url.replace(/\/+$/, "")}/configure.js`;
    Object.assign(script.dataset, { key, api: url, market, locale });
    script.onload = () => done();
    script.onerror = () => {
      script.remove();
      file = null;
      failed(new Error("configure.js"));
    };
    document.head.append(script);
  }));
}

export interface LensesProps {
  /** The server's id of the line. */
  line: string;
  title: string;
  /** The step to open at. */
  at?: string;
  open: boolean;
  onClose(): void;
  onSaved(): void;
}

export function Lenses({ line, title, at, open, onClose, onSaved }: LensesProps) {
  const say = useWords();
  const { Sheet, Notice } = useParts();
  const { url, publishableKey } = useServer();
  const { cart } = useCart();
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const box = useRef<HTMLDivElement>(null);
  const saved = useRef(onSaved);
  saved.current = onSaved;
  const market = cart?.market ?? "";
  useEffect(() => {
    if (state !== "loading") return;
    let gone = false;
    load(url, publishableKey, market, say.locale).then(
      () => gone || setState("ready"),
      () => gone || setState("failed"),
    );
    return () => void (gone = true);
  }, [state, url, publishableKey, market, say.locale]);
  useEffect(() => {
    const element = box.current;
    const heard = () => saved.current();
    element?.addEventListener("shop:added", heard);
    return () => element?.removeEventListener("shop:added", heard);
  }, []);
  // Opened again: the line may have changed since, its quantity too. What was typed stays.
  const before = useRef(open);
  useEffect(() => {
    if (open && !before.current) document.dispatchEvent(new Event("shop:refresh"));
    before.current = open;
  }, [open]);
  // The form draws itself once it has read the line; what is answered already is passed over.
  useEffect(() => {
    if (state !== "ready" || !at) return;
    const name = CSS.escape(at);
    let tries = 0;
    const timer = setInterval(() => {
      const root = box.current?.querySelector("shop-configurator")?.shadowRoot;
      const step = root?.querySelector(`[data-key="s-${name}"],[data-step="${name}"]`);
      if (step) (step.closest("fieldset") ?? step).scrollIntoView({ block: "start" });
      if (step || ++tries > 60) clearInterval(timer);
    }, 150);
    return () => clearInterval(timer);
  }, [state, at]);
  return (
    <Sheet open={open} title={title} onClose={onClose}>
      <div ref={box} className="bsc-lenses" aria-busy={state === "loading"}>
        {state === "loading" && <p role="status">{say("ck.sending")}</p>}
        {state === "failed" && (
          <Notice tone="bad" role="alert" title={say("ck.down")}>
            <button type="button" className="bsc-quiet" onClick={() => setState("loading")}>
              {say("ck.check")}
            </button>
          </Notice>
        )}
        {state === "ready" && createElement("shop-configurator", { line, theme: "light" })}
      </div>
    </Sheet>
  );
}

/**
 * The address in one box: type, choose a line with the arrow keys or a finger. "Enter it by hand"
 * is always under it, and the page is told to show the fields when the search has no answer.
 */
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import type { AddressInput } from "../../core/types.ts";
import { useCheckout } from "../../react/index.ts";
import { useParts } from "../context.ts";
import { useWords } from "../words.ts";

/** Fewer letters find everything and nothing. */
const LEAST = 3;
/** A rest between two keys, so that not every letter is asked for. */
const REST = 200;

export interface AddressBoxProps {
  country: string;
  error: string | undefined;
  /** Not while a complete address stands above it. */
  required: boolean;
  autoFocus: boolean;
  /** The search had an answer: it is there. */
  onFound(): void;
  onPicked(address: Partial<AddressInput>): void;
  /** Show the fields. With what was typed when the search had no answer, without when asked to. */
  onManual(typed?: string): void;
}

export function AddressBox({ country, error, required, autoFocus, onFound, onPicked, onManual }: AddressBoxProps) {
  const say = useWords();
  const { Field } = useParts();
  const { searchAddress, pickAddress } = useCheckout();
  const id = useId();
  const [text, setText] = useState("");
  const [found, setFound] = useState<{ id: string; label: string }[]>([]);
  const [at, setAt] = useState(-1);
  const [picking, setPicking] = useState(false);
  const asking = useRef<AbortController>(undefined);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const list = useRef<HTMLUListElement>(null);

  /** Ends what is on its way and gives the signal of the next call. */
  const next = () => {
    clearTimeout(timer.current);
    asking.current?.abort();
    return (asking.current = new AbortController()).signal;
  };
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      asking.current?.abort();
    },
    [],
  );
  useEffect(() => {
    list.current?.children[at]?.scrollIntoView({ block: "nearest" });
  }, [at]);

  const close = () => {
    setFound([]);
    setAt(-1);
  };
  const look = (typed: string) => {
    setText(typed);
    setAt(-1);
    setPicking(false);
    const signal = next();
    if (typed.trim().length < LEAST) return close();
    timer.current = setTimeout(async () => {
      const answer = await searchAddress!(typed.trim(), country, signal).catch(() => []);
      if (signal.aborted) return;
      if (!answer.length) return onManual(typed);
      setFound(answer);
      onFound();
    }, REST);
  };
  const pick = async (which: string) => {
    const signal = next();
    setPicking(true);
    const address = await pickAddress(which, signal).catch(() => ({}) as Partial<AddressInput>);
    if (signal.aborted) return;
    if (address.line1) onPicked(address);
    else onManual(text);
  };
  const key = (event: KeyboardEvent) => {
    // The keys of an input method choose its letters.
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Enter" && text) {
      // Enter chooses here; it does not pay.
      event.preventDefault();
      if (found[at] && !picking) void pick(found[at].id);
    } else if (event.key === "Escape" && found.length) {
      event.preventDefault();
      next();
      close();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!found.length) return look(text);
      const step = event.key === "ArrowDown" ? 1 : -1;
      setAt(at < 0 && step < 0 ? found.length - 1 : (at + step + found.length) % found.length);
    }
  };
  const open = found.length > 0;
  return (
    <div className="bsc-search">
      <Field
        label={say("ck.address")}
        name="address-search"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={open ? `${id}-list` : undefined}
        aria-activedescendant={at >= 0 ? `${id}-${at}` : undefined}
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        autoFocus={autoFocus}
        required={required}
        placeholder={say("ck.address.hint")}
        value={text}
        error={error}
        onChange={(event) => look(event.target.value)}
        onKeyDown={key}
      />
      <p className="bsc-sr" role="status">
        {open && say("ck.address.found", { n: found.length })}
      </p>
      {open && (
        <ul className="bsc-found" id={`${id}-list`} role="listbox" aria-label={say("ck.address")} aria-busy={picking} ref={list}>
          {found.map((each, index) => (
            <li
              key={each.id}
              id={`${id}-${index}`}
              role="option"
              aria-selected={index === at}
              // The box keeps the focus, and a phone its keyboard, until something is chosen.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                if (picking) return;
                setAt(index);
                void pick(each.id);
              }}
            >
              {each.label}
            </li>
          ))}
        </ul>
      )}
      <button type="button" className="bsc-link" onClick={() => onManual()}>
        {say("ck.address.manual")}
      </button>
    </div>
  );
}

export interface AddressShownProps {
  /** The parts of the address in the order to show. */
  parts: (string | false | null | undefined)[];
  /** It was just chosen: the box it was typed in is gone, so the focus comes here. */
  focus: boolean;
  onChange(): void;
}

/** A complete address as one short block. */
export function AddressShown({ parts, focus, onChange }: AddressShownProps) {
  const say = useWords();
  const block = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (focus) block.current?.focus();
  }, [focus]);
  return (
    <div className="bsc-known">
      <p ref={block} tabIndex={-1}>
        <strong>{say("ck.address")}</strong> <span>{parts.filter(Boolean).join(", ")}</span>
      </p>
      <button type="button" className="bsc-link" onClick={onChange}>
        {say("change")}
      </button>
    </div>
  );
}

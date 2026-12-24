/**
 * A panel over the page, from the right and from the bottom on a phone. The browser's own modal
 * dialog: focus is held inside, Escape closes, and focus goes back to what opened it.
 */
import { useEffect, useId, useRef, type ReactNode } from "react";
import { useWords } from "../words.ts";

export interface SheetProps {
  open: boolean;
  title: string;
  onClose(): void;
  children: ReactNode;
}

export function Sheet({ open, title, onClose, children }: SheetProps) {
  const say = useWords();
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const element = dialog.current;
    if (!element || element.open === open) return;
    if (open) element.showModal();
    else element.close();
  }, [open]);
  return (
    // A press on the ground around it is a press on the dialog itself.
    <dialog ref={dialog} className="bsc-sheet" aria-labelledby={id} onClose={onClose} onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}>
      <div>
        <header>
          <h2 id={id}>{title}</h2>
          <button type="button" className="bsc-close" aria-label={say("close")} onClick={() => dialog.current?.close()}>
            ×
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}

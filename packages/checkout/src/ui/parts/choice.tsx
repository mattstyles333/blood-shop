import { useId, type ReactNode } from "react";

export interface ChoiceProps {
  legend: string;
  value: string | null;
  options: { value: string; label: string; detail?: ReactNode; side?: ReactNode; disabled?: boolean }[];
  onChange(value: string): void;
}

/** One of a few, each a whole row to press. */
export function Choice({ legend, value, options, onChange }: ChoiceProps) {
  const name = useId();
  return (
    <fieldset className="bsc-choice">
      <legend>{legend}</legend>
      {options.map((each) => (
        <label key={each.value}>
          <input type="radio" name={name} value={each.value} checked={value === each.value} disabled={each.disabled} onChange={() => onChange(each.value)} />
          <span>
            {each.label}
            {each.detail && <small>{each.detail}</small>}
          </span>
          {each.side}
        </label>
      ))}
    </fieldset>
  );
}

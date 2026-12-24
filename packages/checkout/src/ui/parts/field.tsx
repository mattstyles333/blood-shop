import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from "react";

interface Common {
  label: string;
  error?: string | undefined;
  /** Said under the field, e.g. why a phone number is asked. */
  hint?: string | undefined;
}

function Around({ id, label, error, hint, children }: Common & { id: string; children: ReactNode }) {
  return (
    <div className="bsc-field">
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && !error && (
        <p className="bsc-hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
      {error && (
        <p className="bsc-error" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}

const described = (id: string, error: string | undefined, hint: string | undefined) => (error ? `${id}-error` : hint ? `${id}-hint` : undefined);

export type FieldProps = Common & InputHTMLAttributes<HTMLInputElement>;

export function Field({ label, error, hint, ...input }: FieldProps) {
  const made = useId();
  const id = input.id ?? made;
  return (
    <Around id={id} label={label} error={error} hint={hint}>
      <input {...input} id={id} aria-invalid={error ? true : undefined} aria-describedby={described(id, error, hint)} />
    </Around>
  );
}

export type SelectProps = Common & SelectHTMLAttributes<HTMLSelectElement> & { options: { value: string; label: string }[] };

export function Select({ label, error, hint, options, ...select }: SelectProps) {
  const made = useId();
  const id = select.id ?? made;
  return (
    <Around id={id} label={label} error={error} hint={hint}>
      <select {...select} id={id} aria-invalid={error ? true : undefined} aria-describedby={described(id, error, hint)}>
        {options.map((each) => (
          <option key={each.value} value={each.value}>
            {each.label}
          </option>
        ))}
      </select>
    </Around>
  );
}

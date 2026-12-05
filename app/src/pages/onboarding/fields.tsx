import type { InputHTMLAttributes, ReactNode } from "react";
import type { Option } from "./reference-data";

/**
 * Form controls shared by onboarding and the investment plan questionnaire.
 * Each control is generic over the form's shape: pass `form`, `errors` and
 * `update` (usually by spreading a step's props) and the `name` is checked
 * against the form's fields of the right type.
 */
export type FormProps<F> = {
  form: F;
  errors: Partial<Record<keyof F, string>>;
  update: <K extends keyof F>(name: K, value: F[K]) => void;
};

type KeysOfType<F, T> = { [K in keyof F]-?: F[K] extends T ? K : never }[keyof F] & string;

export type StringField<F> = KeysOfType<F, string>;
export type BooleanField<F> = KeysOfType<F, boolean>;
export type StringListField<F> = KeysOfType<F, string[]>;

const fieldId = (name: string) => `field-${name}`;

type FieldShellProps = {
  name: string;
  label: string;
  hint?: ReactNode;
  error?: string;
  className?: string;
  children: ReactNode;
};

const FieldShell = ({ name, label, hint, error, className, children }: FieldShellProps) => (
  <div className={`onboarding-field ${className ?? ""}`}>
    <label htmlFor={fieldId(name)}>{label}</label>
    {children}
    {error ? (
      <small id={`${fieldId(name)}-error`} role="alert">
        {error}
      </small>
    ) : (
      hint && <small className="hint">{hint}</small>
    )}
  </div>
);

type TextFieldProps<F> = FormProps<F> &
  Omit<InputHTMLAttributes<HTMLInputElement>, "name" | "value" | "onChange" | "form"> & {
    name: StringField<F>;
    label: string;
    hint?: ReactNode;
    className?: string;
    format?: (value: string) => string;
  };

export const TextField = <F,>({
  form,
  errors,
  update,
  name,
  label,
  hint,
  className,
  format,
  ...inputProps
}: TextFieldProps<F>) => (
  <FieldShell name={name} label={label} hint={hint} error={errors[name]} className={className}>
    <input
      id={fieldId(name)}
      name={name}
      value={String(form[name])}
      onChange={(event) =>
        update(name, (format ? format(event.target.value) : event.target.value) as F[typeof name])
      }
      aria-invalid={Boolean(errors[name])}
      aria-describedby={errors[name] ? `${fieldId(name)}-error` : undefined}
      {...inputProps}
    />
  </FieldShell>
);

type SelectFieldProps<F> = FormProps<F> & {
  name: StringField<F>;
  label: string;
  options: Option[];
  placeholder?: string;
  hint?: ReactNode;
  className?: string;
  autoComplete?: string;
};

export const SelectField = <F,>({
  form,
  errors,
  update,
  name,
  label,
  options,
  placeholder = "Select…",
  hint,
  className,
  autoComplete,
}: SelectFieldProps<F>) => (
  <FieldShell name={name} label={label} hint={hint} error={errors[name]} className={className}>
    <select
      id={fieldId(name)}
      name={name}
      value={String(form[name])}
      autoComplete={autoComplete}
      onChange={(event) => update(name, event.target.value as F[typeof name])}
      aria-invalid={Boolean(errors[name])}
      aria-describedby={errors[name] ? `${fieldId(name)}-error` : undefined}
    >
      <option value="" disabled>
        {placeholder}
      </option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  </FieldShell>
);

type ChoiceFieldProps<F> = FormProps<F> & {
  name: StringField<F>;
  label: ReactNode;
  options: Option[];
  hint?: ReactNode;
  className?: string;
};

/** Single-choice pills (radio group). */
export const ChoiceField = <F,>({
  form,
  errors,
  update,
  name,
  label,
  options,
  hint,
  className,
}: ChoiceFieldProps<F>) => (
  <fieldset className={`onboarding-fieldset ${className ?? ""}`} aria-invalid={Boolean(errors[name])}>
    <legend>{label}</legend>
    <div className="onboarding-chips" role="radiogroup">
      {options.map((option) => (
        <label key={option.value} className={form[name] === option.value ? "selected" : ""}>
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={form[name] === option.value}
            onChange={() => update(name, option.value as F[typeof name])}
          />
          {option.label}
        </label>
      ))}
    </div>
    {errors[name] ? <small role="alert">{errors[name]}</small> : hint && <small className="hint">{hint}</small>}
  </fieldset>
);

type MultiChoiceFieldProps<F> = FormProps<F> & {
  name: StringListField<F>;
  label: ReactNode;
  options: Option[];
  hint?: ReactNode;
  className?: string;
};

/** Multiple-choice pills (checkbox group) for a string[] field. */
export const MultiChoiceField = <F,>({
  form,
  errors,
  update,
  name,
  label,
  options,
  hint,
  className,
}: MultiChoiceFieldProps<F>) => {
  const selected = form[name] as string[];
  const toggle = (value: string) =>
    update(
      name,
      (selected.includes(value)
        ? selected.filter((item) => item !== value)
        : [...selected, value]) as F[typeof name],
    );

  return (
    <fieldset className={`onboarding-fieldset ${className ?? ""}`} aria-invalid={Boolean(errors[name])}>
      <legend>{label}</legend>
      <div className="onboarding-chips">
        {options.map((option) => (
          <label key={option.value} className={selected.includes(option.value) ? "selected" : ""}>
            <input
              type="checkbox"
              checked={selected.includes(option.value)}
              onChange={() => toggle(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
      {errors[name] ? <small role="alert">{errors[name]}</small> : hint && <small className="hint">{hint}</small>}
    </fieldset>
  );
};

type CheckboxFieldProps<F> = FormProps<F> & {
  name: BooleanField<F>;
  children: ReactNode;
};

export const CheckboxField = <F,>({ form, errors, update, name, children }: CheckboxFieldProps<F>) => (
  <div className="onboarding-check-wrap">
    <label className="onboarding-check">
      <input
        type="checkbox"
        name={name}
        checked={Boolean(form[name])}
        onChange={(event) => update(name, event.target.checked as F[typeof name])}
        aria-invalid={Boolean(errors[name])}
      />
      <span>{children}</span>
    </label>
    {errors[name] && <small role="alert">{errors[name]}</small>}
  </div>
);

type YesNoFieldProps<F> = FormProps<F> & {
  name: BooleanField<F>;
  question: ReactNode;
  children?: ReactNode;
};

/** A yes/no question that reveals follow-up fields when answered yes. */
export const YesNoField = <F,>({ form, update, name, question, children }: YesNoFieldProps<F>) => (
  <div className="onboarding-question">
    <div className="onboarding-question-row">
      <p>{question}</p>
      <div className="onboarding-chips compact" role="radiogroup">
        {[false, true].map((value) => (
          <label key={String(value)} className={form[name] === value ? "selected" : ""}>
            <input
              type="radio"
              name={name}
              checked={form[name] === value}
              onChange={() => update(name, value as F[typeof name])}
            />
            {value ? "Yes" : "No"}
          </label>
        ))}
      </div>
    </div>
    {Boolean(form[name]) && children && <div className="onboarding-followup">{children}</div>}
  </div>
);

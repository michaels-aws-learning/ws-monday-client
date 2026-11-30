import type { InputHTMLAttributes, ReactNode } from "react";
import type { FieldName, OnboardingForm, StepProps } from "./onboarding-model";
import type { Option } from "./reference-data";

type FieldsOfType<T> = {
  [K in FieldName]: OnboardingForm[K] extends T ? K : never;
}[FieldName];

export type StringField = FieldsOfType<string>;
export type BooleanField = FieldsOfType<boolean>;

const fieldId = (name: string) => `onboarding-${name}`;

type FieldShellProps = {
  name: FieldName;
  label: string;
  hint?: string;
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

type TextFieldProps = StepProps &
  Omit<InputHTMLAttributes<HTMLInputElement>, "name" | "value" | "onChange" | "form"> & {
    name: StringField;
    label: string;
    hint?: string;
    className?: string;
    format?: (value: string) => string;
  };

export const TextField = ({
  form,
  errors,
  update,
  name,
  label,
  hint,
  className,
  format,
  ...inputProps
}: TextFieldProps) => (
  <FieldShell name={name} label={label} hint={hint} error={errors[name]} className={className}>
    <input
      id={fieldId(name)}
      name={name}
      value={form[name]}
      onChange={(event) =>
        update(name, (format ? format(event.target.value) : event.target.value) as never)
      }
      aria-invalid={Boolean(errors[name])}
      aria-describedby={errors[name] ? `${fieldId(name)}-error` : undefined}
      {...inputProps}
    />
  </FieldShell>
);

type SelectFieldProps = StepProps & {
  name: StringField;
  label: string;
  options: Option[];
  placeholder?: string;
  hint?: string;
  className?: string;
  autoComplete?: string;
};

export const SelectField = ({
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
}: SelectFieldProps) => (
  <FieldShell name={name} label={label} hint={hint} error={errors[name]} className={className}>
    <select
      id={fieldId(name)}
      name={name}
      value={form[name]}
      autoComplete={autoComplete}
      onChange={(event) => update(name, event.target.value as never)}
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

type ChoiceFieldProps = StepProps & {
  name: StringField;
  label: string;
  options: Option[];
  className?: string;
};

/** Single-choice pills (radio group). */
export const ChoiceField = ({ form, errors, update, name, label, options, className }: ChoiceFieldProps) => (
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
            onChange={() => update(name, option.value as never)}
          />
          {option.label}
        </label>
      ))}
    </div>
    {errors[name] && <small role="alert">{errors[name]}</small>}
  </fieldset>
);

type CheckboxFieldProps = StepProps & {
  name: BooleanField;
  children: ReactNode;
};

export const CheckboxField = ({ form, errors, update, name, children }: CheckboxFieldProps) => (
  <div className="onboarding-check-wrap">
    <label className="onboarding-check">
      <input
        type="checkbox"
        name={name}
        checked={form[name]}
        onChange={(event) => update(name, event.target.checked)}
        aria-invalid={Boolean(errors[name])}
      />
      <span>{children}</span>
    </label>
    {errors[name] && <small role="alert">{errors[name]}</small>}
  </div>
);

type YesNoFieldProps = StepProps & {
  name: BooleanField;
  question: ReactNode;
  children?: ReactNode;
};

/** A yes/no question that reveals follow-up fields when answered yes. */
export const YesNoField = ({ form, update, name, question, children }: YesNoFieldProps) => (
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
              onChange={() => update(name, value)}
            />
            {value ? "Yes" : "No"}
          </label>
        ))}
      </div>
    </div>
    {form[name] && children && <div className="onboarding-followup">{children}</div>}
  </div>
);

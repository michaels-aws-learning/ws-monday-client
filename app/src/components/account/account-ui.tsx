import type { ReactNode } from "react";
import { getApiErrorMessage } from "../../redux/api/broker-api";
import { labelize, statusTone } from "./account-format";
import "./account.css";

export const StatusBadge = ({ status, label }: { status?: string | null; label?: string }) => (
  <span className={`account-badge ${statusTone(status)}`}>{label ?? labelize(status)}</span>
);

type SectionProps = {
  eyebrow?: string;
  title: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
};

export const Section = ({ eyebrow, title, actions, children, className }: SectionProps) => (
  <section className={`panel account-section ${className ?? ""}`}>
    <div className="panel-heading">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2>{title}</h2>
      </div>
      {actions && <div className="account-section-actions">{actions}</div>}
    </div>
    {children}
  </section>
);

export type DetailItem = { label: string; value: ReactNode; hint?: string; className?: string };

/** Falsy items are skipped, so callers can write `condition && { label, value }`. */
export const DetailList = ({ items, columns = 2 }: { items: (DetailItem | false | null | undefined | "" | 0)[]; columns?: 1 | 2 | 3 }) => (
  <dl className={`account-details cols-${columns}`}>
    {items.filter((item): item is DetailItem => Boolean(item)).map((item) => (
      <div key={item.label} className={item.className}>
        <dt title={item.hint}>{item.label}</dt>
        <dd>{item.value === "" || item.value === null || item.value === undefined ? "—" : item.value}</dd>
      </div>
    ))}
  </dl>
);

export const QueryState = ({
  isLoading,
  error,
  loadingText = "Loading…",
  children,
}: {
  isLoading?: boolean;
  error?: unknown;
  loadingText?: string;
  children: ReactNode;
}) => {
  if (isLoading) return <p className="account-muted" role="status">{loadingText}</p>;
  if (error) return <p className="error-message" role="alert">{getApiErrorMessage(error)}</p>;
  return <>{children}</>;
};

export const EmptyState = ({ children }: { children: ReactNode }) => (
  <p className="account-empty">{children}</p>
);

type Tab<T extends string> = { value: T; label: string; count?: number };

export const Tabs = <T extends string>({
  tabs,
  value,
  onChange,
  label,
}: {
  tabs: Tab<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
}) => (
  <div className="account-tabs" role="tablist" aria-label={label}>
    {tabs.map((tab) => (
      <button
        key={tab.value}
        type="button"
        role="tab"
        aria-selected={tab.value === value}
        className={tab.value === value ? "active" : ""}
        onClick={() => onChange(tab.value)}
      >
        {tab.label}
        {tab.count !== undefined && <span>{tab.count}</span>}
      </button>
    ))}
  </div>
);

export const Segmented = <T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
}) => (
  <div className="account-segmented" role="radiogroup" aria-label={label}>
    {options.map((option) => (
      <button
        key={option.value}
        type="button"
        role="radio"
        aria-checked={option.value === value}
        className={option.value === value ? "active" : ""}
        onClick={() => onChange(option.value)}
      >
        {option.label}
      </button>
    ))}
  </div>
);

export const NoAccount = () => (
  <div className="page-wrap">
    <p className="account-empty">
      Your brokerage account isn't open yet. Once it's approved, its details appear here.
    </p>
  </div>
);

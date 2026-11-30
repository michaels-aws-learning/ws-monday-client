const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

const toNumber = (value: unknown) => {
  if (value === null || value === undefined || value === "") return undefined;
  const number = Number(value);
  return Number.isFinite(number) ? number : undefined;
};

export const money = (value: unknown, fallback = "—") => {
  const number = toNumber(value);
  return number === undefined ? fallback : usd.format(number);
};

export const signedMoney = (value: unknown) => {
  const number = toNumber(value);
  if (number === undefined) return "—";
  return `${number >= 0 ? "+" : "−"}${usd.format(Math.abs(number))}`;
};

/** Formats a fraction (0.0123) as a signed percent (+1.23%). */
export const signedPercent = (fraction: unknown) => {
  const number = toNumber(fraction);
  if (number === undefined) return "—";
  return `${number >= 0 ? "+" : "−"}${Math.abs(number * 100).toFixed(2)}%`;
};

export const quantity = (value: unknown) => {
  const number = toNumber(value);
  return number === undefined ? "—" : number.toLocaleString(undefined, { maximumFractionDigits: 9 });
};

export const tone = (value: unknown) => {
  const number = toNumber(value);
  return number === undefined || number === 0 ? "" : number > 0 ? "positive" : "negative";
};

export const dateTime = (value?: string | null) =>
  value
    ? new Date(value).toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })
    : "—";

export const dateOnly = (value?: string | null) => {
  if (!value) return "—";
  // Plain YYYY-MM-DD dates are calendar dates; don't shift them by time zone.
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00`) : new Date(value);
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
};

/** snake_case / UPPER_CASE enum value → "Sentence case". */
export const labelize = (value?: string | null) => {
  if (!value) return "—";
  const text = value.replace(/_/g, " ").toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
};

export const yesNo = (value?: boolean | null) =>
  value === undefined || value === null ? "—" : value ? "Yes" : "No";

export const maskTail = (value?: string | null, visible = 4) =>
  value ? `•••• ${value.replace(/[^0-9A-Za-z]/g, "").slice(-visible)}` : "—";

export type BadgeTone = "positive" | "negative" | "pending" | "neutral";

const positiveStatuses = new Set(["ACTIVE", "APPROVED", "COMPLETE", "FILLED", "EXECUTED", "PASS"]);
const negativeStatuses = new Set([
  "REJECTED", "SUBMISSION_FAILED", "ACCOUNT_CLOSED", "CANCELED", "EXPIRED", "RETURNED",
  "INACTIVE", "STOPPED", "SUSPENDED", "FAIL", "DISABLED",
]);
const neutralStatuses = new Set(["REPLACED", "DONE_FOR_DAY", "CALCULATED"]);

export const statusTone = (status?: string | null): BadgeTone => {
  const key = (status ?? "").toUpperCase();
  if (positiveStatuses.has(key)) return "positive";
  if (negativeStatuses.has(key)) return "negative";
  if (neutralStatuses.has(key)) return "neutral";
  return "pending";
};

const openOrderStatuses = new Set([
  "new", "partially_filled", "accepted", "pending_new", "accepted_for_bidding", "held",
]);

export const isOrderOpen = (status?: string | null) => openOrderStatuses.has(status ?? "");

/** Statuses Alpaca refuses to replace. */
export const isOrderReplaceable = (status?: string | null) =>
  status === "new" || status === "partially_filled";

const activityLabels: Record<string, string> = {
  FILL: "Trade",
  CSD: "Cash deposit",
  CSW: "Cash withdrawal",
  CSR: "Cash receipt",
  DIV: "Dividend",
  DIVCGL: "Dividend (long-term gain)",
  DIVCGS: "Dividend (short-term gain)",
  DIVNRA: "Dividend (NRA withholding)",
  DIVROC: "Return of capital",
  DIVTXEX: "Dividend (tax exempt)",
  DIVWH: "Dividend withholding",
  INT: "Interest",
  FEE: "Fee",
  CFEE: "Crypto fee",
  JNL: "Journal",
  JNLC: "Cash journal",
  JNLS: "Stock journal",
  ACATC: "ACATS cash transfer",
  ACATS: "ACATS stock transfer",
  SPLIT: "Stock split",
  SPIN: "Spin-off",
  MA: "Merger / acquisition",
  NC: "Name change",
  REORG: "Reorganization",
  OPASN: "Option assignment",
  OPEXP: "Option expiration",
  OPEXC: "Option exercise",
  OCT: "Outgoing cash transfer",
  WH: "Withholding",
  MEM: "Memo",
};

export const activityLabel = (type: string) => activityLabels[type] ?? type;

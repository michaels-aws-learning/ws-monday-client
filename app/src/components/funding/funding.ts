import type {
  BrokerAchRelationship,
  BrokerTransfer,
  BrokerTransferStatus,
} from "../../redux/api/broker-api";

export const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

export const MIN_DEPOSIT = 1;
export const quickAmounts = [100, 500, 1000, 5000];

/** ABA routing numbers are 9 digits with a weighted (3-7-1) mod-10 checksum. */
export const isValidRoutingNumber = (value: string) => {
  if (!/^\d{9}$/.test(value)) return false;
  const d = value.split("").map(Number);
  const sum =
    3 * (d[0] + d[3] + d[6]) + 7 * (d[1] + d[4] + d[7]) + (d[2] + d[5] + d[8]);
  return sum % 10 === 0;
};

export const isValidBankAccountNumber = (value: string) => /^\d{4,17}$/.test(value);

/** Parses a dollar amount with at most 2 decimals; undefined when invalid. */
export const parseAmount = (value: string) => {
  const trimmed = value.replace(/[$,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return undefined;
  const amount = Number(trimmed);
  return Number.isFinite(amount) ? amount : undefined;
};

export const lastFour = (value: string) => value.replace(/\D/g, "").slice(-4);

export const bankLabel = (bank: BrokerAchRelationship) =>
  `${bank.nickname || (bank.bank_account_type === "SAVINGS" ? "Savings" : "Checking")} ••${lastFour(bank.bank_account_number)}`;

export const isBankUsable = (bank: BrokerAchRelationship) => bank.status === "APPROVED";
export const isBankPending = (bank: BrokerAchRelationship) =>
  bank.status === "QUEUED" || bank.status === "PENDING";

const transferStatusLabels: Record<BrokerTransferStatus, string> = {
  QUEUED: "Queued",
  APPROVAL_PENDING: "Awaiting approval",
  PENDING: "Pending",
  SENT_TO_CLEARING: "Processing",
  APPROVED: "Approved",
  COMPLETE: "Complete",
  REJECTED: "Rejected",
  CANCELED: "Canceled",
  RETURNED: "Returned",
};

export const transferStatusLabel = (status: BrokerTransferStatus) =>
  transferStatusLabels[status] ?? status;

export const transferTone = (status: BrokerTransferStatus) =>
  status === "COMPLETE"
    ? "positive"
    : status === "REJECTED" || status === "CANCELED" || status === "RETURNED"
      ? "negative"
      : "pending";

/** Only a transfer that hasn't been sent to clearing can be canceled. */
export const isTransferCancelable = (transfer: BrokerTransfer) =>
  transfer.status === "QUEUED" || transfer.status === "APPROVAL_PENDING";

export const isTransferInFlight = (transfer: BrokerTransfer) =>
  transferTone(transfer.status) === "pending";

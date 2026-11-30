import { useState, type FormEvent } from "react";
import {
  getApiErrorMessage,
  useCreateAchRelationshipMutation,
  type BrokerBankAccountType,
} from "../../redux/api/broker-api";
import { Button } from "../ui/button";
import { isValidBankAccountNumber, isValidRoutingNumber } from "./funding";

type LinkBankFormProps = {
  accountId: string;
  defaultOwnerName?: string;
  onLinked: () => void;
  onCancel?: () => void;
};

type Errors = Partial<Record<"owner" | "routing" | "account" | "confirm", string>>;

const digits = (value: string, max: number) => value.replace(/\D/g, "").slice(0, max);

export const LinkBankForm = ({ accountId, defaultOwnerName = "", onLinked, onCancel }: LinkBankFormProps) => {
  const [createRelationship, { isLoading, error, reset }] = useCreateAchRelationshipMutation();
  const [ownerName, setOwnerName] = useState(defaultOwnerName);
  const [accountType, setAccountType] = useState<BrokerBankAccountType>("CHECKING");
  const [routingNumber, setRoutingNumber] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [confirmNumber, setConfirmNumber] = useState("");
  const [nickname, setNickname] = useState("");
  const [errors, setErrors] = useState<Errors>({});

  const clear = (field: keyof Errors) => {
    setErrors((current) => ({ ...current, [field]: undefined }));
    if (error) reset();
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const next: Errors = {};
    if (!ownerName.trim()) next.owner = "Enter the name on the bank account.";
    if (!isValidRoutingNumber(routingNumber)) next.routing = "Enter a valid 9-digit routing number.";
    if (!isValidBankAccountNumber(accountNumber)) next.account = "Enter a 4–17 digit account number.";
    else if (accountNumber !== confirmNumber) next.confirm = "Account numbers don't match.";
    setErrors(next);
    if (Object.keys(next).length) return;

    try {
      await createRelationship({
        accountId,
        relationship: {
          account_owner_name: ownerName.trim(),
          bank_account_type: accountType,
          bank_account_number: accountNumber,
          bank_routing_number: routingNumber,
          ...(nickname.trim() ? { nickname: nickname.trim() } : {}),
        },
      }).unwrap();
      onLinked();
    } catch {
      // Shown through the mutation's `error`.
    }
  };

  return (
    <form className="funding-form" onSubmit={submit} noValidate>
      <p className="funding-intro">
        Link the U.S. bank account you'll transfer from. It must be in your name.
      </p>

      <div className="funding-segmented" role="radiogroup" aria-label="Account type">
        {(["CHECKING", "SAVINGS"] as const).map((type) => (
          <button
            key={type}
            type="button"
            role="radio"
            aria-checked={accountType === type}
            className={accountType === type ? "active" : ""}
            onClick={() => setAccountType(type)}
          >
            {type === "CHECKING" ? "Checking" : "Savings"}
          </button>
        ))}
      </div>

      <label className="funding-field">
        <span>Name on account</span>
        <input
          value={ownerName}
          onChange={(event) => {
            setOwnerName(event.target.value);
            clear("owner");
          }}
          autoComplete="name"
          aria-invalid={Boolean(errors.owner)}
        />
        {errors.owner && <small role="alert">{errors.owner}</small>}
      </label>

      <label className="funding-field">
        <span>Routing number</span>
        <input
          value={routingNumber}
          onChange={(event) => {
            setRoutingNumber(digits(event.target.value, 9));
            clear("routing");
          }}
          inputMode="numeric"
          autoComplete="off"
          placeholder="9 digits"
          aria-invalid={Boolean(errors.routing)}
        />
        {errors.routing && <small role="alert">{errors.routing}</small>}
      </label>

      <label className="funding-field">
        <span>Account number</span>
        <input
          value={accountNumber}
          onChange={(event) => {
            setAccountNumber(digits(event.target.value, 17));
            clear("account");
          }}
          inputMode="numeric"
          autoComplete="off"
          type="password"
          aria-invalid={Boolean(errors.account)}
        />
        {errors.account && <small role="alert">{errors.account}</small>}
      </label>

      <label className="funding-field">
        <span>Confirm account number</span>
        <input
          value={confirmNumber}
          onChange={(event) => {
            setConfirmNumber(digits(event.target.value, 17));
            clear("confirm");
          }}
          inputMode="numeric"
          autoComplete="off"
          aria-invalid={Boolean(errors.confirm)}
        />
        {errors.confirm && <small role="alert">{errors.confirm}</small>}
      </label>

      <label className="funding-field">
        <span>Nickname (optional)</span>
        <input
          value={nickname}
          onChange={(event) => setNickname(event.target.value)}
          placeholder="e.g. Everyday checking"
          maxLength={40}
        />
      </label>

      {error && (
        <p className="error-message" role="alert">
          {getApiErrorMessage(error)}
        </p>
      )}

      <div className="funding-actions">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} disabled={isLoading}>
            Cancel
          </Button>
        )}
        <Button type="submit" className="funding-primary" disabled={isLoading}>
          {isLoading ? "Linking…" : "Link bank account"}
        </Button>
      </div>
    </form>
  );
};

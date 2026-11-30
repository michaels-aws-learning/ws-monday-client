import { useAuth0 } from "@auth0/auth0-react";
import { ArrowLeft, Building2, CheckCircle2, Landmark, Plus, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import {
  getApiErrorMessage,
  useCancelTransferMutation,
  useCreateTransferMutation,
  useDeleteAchRelationshipMutation,
  useGetAchRelationshipsQuery,
  useGetTransfersQuery,
  type BrokerAchRelationship,
  type BrokerTransfer,
} from "../../redux/api/broker-api";
import { useBrokerAccount } from "../../redux/api/use-broker-account";
import { Button } from "../ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "../ui/sheet";
import {
  bankLabel,
  currency,
  isBankPending,
  isBankUsable,
  isTransferCancelable,
  isTransferInFlight,
  MIN_DEPOSIT,
  parseAmount,
  quickAmounts,
  transferStatusLabel,
  transferTone,
} from "./funding";
import { LinkBankForm } from "./link-bank-form";
import "./add-funds.css";

type View = "deposit" | "link" | "review" | "done";

type AddFundsSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

const EMPTY_BANKS: BrokerAchRelationship[] = [];
const EMPTY_TRANSFERS: BrokerTransfer[] = [];

const titles: Record<View, { title: string; description: string }> = {
  deposit: { title: "Add funds", description: "Deposit cash from your linked bank account." },
  link: { title: "Link a bank", description: "Connect a bank account to fund your brokerage account." },
  review: { title: "Review deposit", description: "Confirm the details before we start the transfer." },
  done: { title: "Deposit started", description: "We've started pulling funds from your bank." },
};

export const AddFundsSheet = ({ open, onOpenChange }: AddFundsSheetProps) => {
  const { user } = useAuth0();
  const { accountId } = useBrokerAccount();
  const skip = !open || !accountId;

  const banksQuery = useGetAchRelationshipsQuery(accountId ?? "", { skip });
  const banks = banksQuery.data ?? EMPTY_BANKS;
  // Poll while a newly linked bank is being verified.
  useGetAchRelationshipsQuery(accountId ?? "", {
    skip: skip || !banks.some(isBankPending),
    pollingInterval: 5000,
  });

  const transfersQuery = useGetTransfersQuery({ accountId: accountId ?? "", limit: 10 }, { skip });
  const transfers = transfersQuery.data ?? EMPTY_TRANSFERS;
  const deposits = transfers.filter((transfer) => transfer.direction === "INCOMING");
  // Poll while a deposit is still moving.
  useGetTransfersQuery({ accountId: accountId ?? "", limit: 10 }, {
    skip: skip || !deposits.some(isTransferInFlight),
    pollingInterval: 15000,
  });

  const [createTransfer, { isLoading: isDepositing, error: depositError, reset: resetDeposit }] =
    useCreateTransferMutation();
  const [cancelTransfer, { isLoading: isCanceling }] = useCancelTransferMutation();
  const [deleteBank, { isLoading: isRemovingBank }] = useDeleteAchRelationshipMutation();

  const [view, setView] = useState<View>("deposit");
  const [selectedBankId, setSelectedBankId] = useState<string>();
  const [amountInput, setAmountInput] = useState("");
  const [amountError, setAmountError] = useState<string>();
  const [completed, setCompleted] = useState<BrokerTransfer>();

  const usableBanks = banks.filter(isBankUsable);
  const visibleBanks = banks.filter((bank) => bank.status !== "CANCELED" && bank.status !== "CANCEL_REQUESTED");
  const selectedBank =
    usableBanks.find((bank) => bank.id === selectedBankId) ?? usableBanks[0];
  const amount = parseAmount(amountInput);
  const needsBank = !banksQuery.isLoading && visibleBanks.length === 0;
  const activeView: View = needsBank && view !== "done" ? "link" : view;

  const close = (nextOpen: boolean) => {
    onOpenChange(nextOpen);
    if (!nextOpen) {
      setView("deposit");
      setAmountInput("");
      setAmountError(undefined);
      setCompleted(undefined);
      resetDeposit();
    }
  };

  const continueToReview = (event: FormEvent) => {
    event.preventDefault();
    if (!selectedBank) return;
    if (amount === undefined) return setAmountError("Enter an amount, like 250 or 250.50.");
    if (amount < MIN_DEPOSIT) return setAmountError(`The minimum deposit is ${currency.format(MIN_DEPOSIT)}.`);
    setAmountError(undefined);
    resetDeposit();
    setView("review");
  };

  const confirmDeposit = async () => {
    if (!accountId || !selectedBank || amount === undefined) return;
    try {
      const transfer = await createTransfer({
        accountId,
        transfer: {
          transfer_type: "ach",
          relationship_id: selectedBank.id,
          amount: amount.toFixed(2),
          direction: "INCOMING",
        },
      }).unwrap();
      setCompleted(transfer);
      setView("done");
    } catch {
      // Shown through the mutation's `error`.
    }
  };

  const removeBank = async (bank: BrokerAchRelationship) => {
    if (!accountId || !window.confirm(`Remove ${bankLabel(bank)}?`)) return;
    try {
      await deleteBank({ accountId, relationshipId: bank.id }).unwrap();
    } catch (error) {
      window.alert(getApiErrorMessage(error));
    }
  };

  const { title, description } = titles[activeView];

  return (
    <Sheet open={open} onOpenChange={close}>
      <SheetContent className="funding-sheet" side="right" showCloseButton={false}>
        <header className="funding-header">
          <div>
            {(activeView === "review" || (activeView === "link" && !needsBank)) && (
              <button type="button" className="funding-back" onClick={() => setView("deposit")}>
                <ArrowLeft /> Back
              </button>
            )}
            <p className="eyebrow">Funding</p>
            <SheetTitle className="funding-title">{title}</SheetTitle>
            <SheetDescription>{description}</SheetDescription>
          </div>
          <Button variant="ghost" size="icon-sm" aria-label="Close" onClick={() => close(false)}>
            <X />
          </Button>
        </header>

        <div className="funding-body">
          {!accountId ? (
            <p className="funding-empty">Your brokerage account isn't ready yet.</p>
          ) : banksQuery.isLoading ? (
            <p className="funding-empty" role="status">Loading your bank accounts…</p>
          ) : banksQuery.error ? (
            <p className="error-message" role="alert">{getApiErrorMessage(banksQuery.error)}</p>
          ) : activeView === "link" ? (
            <LinkBankForm
              accountId={accountId}
              defaultOwnerName={user?.name ?? ""}
              onLinked={() => setView("deposit")}
              onCancel={needsBank ? undefined : () => setView("deposit")}
            />
          ) : activeView === "review" && selectedBank && amount !== undefined ? (
            <div className="funding-form">
              <div className="funding-review-amount">
                <span>Deposit</span>
                <strong>{currency.format(amount)}</strong>
              </div>
              <dl className="funding-review">
                <div>
                  <dt>From</dt>
                  <dd>{bankLabel(selectedBank)}</dd>
                </div>
                <div>
                  <dt>To</dt>
                  <dd>Wall Street Monday brokerage</dd>
                </div>
                <div>
                  <dt>Method</dt>
                  <dd>ACH transfer, no fee</dd>
                </div>
                <div>
                  <dt>Expected</dt>
                  <dd>Usually 1–3 business days</dd>
                </div>
              </dl>
              <p className="funding-note">
                By confirming, you authorize a one-time ACH debit of {currency.format(amount)} from{" "}
                {bankLabel(selectedBank)}.
              </p>
              {depositError && (
                <p className="error-message" role="alert">{getApiErrorMessage(depositError)}</p>
              )}
              <div className="funding-actions">
                <Button type="button" variant="outline" onClick={() => setView("deposit")} disabled={isDepositing}>
                  Edit
                </Button>
                <Button type="button" className="funding-primary" onClick={confirmDeposit} disabled={isDepositing}>
                  {isDepositing ? "Starting deposit…" : `Deposit ${currency.format(amount)}`}
                </Button>
              </div>
            </div>
          ) : activeView === "done" && completed ? (
            <div className="funding-done" role="status">
              <CheckCircle2 />
              <strong>{currency.format(Number(completed.amount))} is on its way</strong>
              <p>
                Status: {transferStatusLabel(completed.status)}. Your cash balance updates once the
                transfer completes, usually within 1–3 business days.
              </p>
              <div className="funding-actions">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setAmountInput("");
                    setCompleted(undefined);
                    setView("deposit");
                  }}
                >
                  Make another deposit
                </Button>
                <Button type="button" className="funding-primary" onClick={() => close(false)}>
                  Done
                </Button>
              </div>
            </div>
          ) : (
            <form className="funding-form" onSubmit={continueToReview} noValidate>
              <fieldset className="funding-banks">
                <legend>From</legend>
                {visibleBanks.map((bank) => {
                  const usable = isBankUsable(bank);
                  const selected = usable && selectedBank?.id === bank.id;
                  return (
                    <div key={bank.id} className={`funding-bank ${selected ? "selected" : ""} ${usable ? "" : "disabled"}`}>
                      <label>
                        <input
                          type="radio"
                          name="bank"
                          checked={selected}
                          disabled={!usable}
                          onChange={() => setSelectedBankId(bank.id)}
                        />
                        <Landmark />
                        <span>
                          <strong>{bankLabel(bank)}</strong>
                          <small>
                            {usable
                              ? bank.account_owner_name
                              : isBankPending(bank)
                                ? "Verifying… this usually takes a few minutes"
                                : bank.status.toLowerCase()}
                          </small>
                        </span>
                      </label>
                      <button
                        type="button"
                        className="funding-link"
                        onClick={() => removeBank(bank)}
                        disabled={isRemovingBank}
                      >
                        Remove
                      </button>
                    </div>
                  );
                })}
                <button type="button" className="funding-add-bank" onClick={() => setView("link")}>
                  <Plus /> Link another bank account
                </button>
              </fieldset>

              <label className="funding-field funding-amount">
                <span>Amount</span>
                <div className={`funding-amount-input ${amountError ? "invalid" : ""}`}>
                  <span aria-hidden="true">$</span>
                  <input
                    value={amountInput}
                    onChange={(event) => {
                      setAmountInput(event.target.value.replace(/[^\d.]/g, ""));
                      setAmountError(undefined);
                    }}
                    inputMode="decimal"
                    placeholder="0.00"
                    aria-invalid={Boolean(amountError)}
                    disabled={!selectedBank}
                  />
                </div>
                {amountError && <small role="alert">{amountError}</small>}
              </label>
              <div className="funding-quick">
                {quickAmounts.map((value) => (
                  <button
                    key={value}
                    type="button"
                    disabled={!selectedBank}
                    className={amount === value ? "active" : ""}
                    onClick={() => {
                      setAmountInput(String(value));
                      setAmountError(undefined);
                    }}
                  >
                    {currency.format(value).replace(".00", "")}
                  </button>
                ))}
              </div>

              <div className="funding-actions">
                <Button type="submit" className="funding-primary" disabled={!selectedBank || !amountInput}>
                  Review deposit
                </Button>
              </div>

              {deposits.length > 0 && (
                <section className="funding-history" aria-label="Recent deposits">
                  <h3>Recent deposits</h3>
                  <ul>
                    {deposits.slice(0, 5).map((transfer) => (
                      <li key={transfer.id}>
                        <Building2 />
                        <span>
                          <strong>{currency.format(Number(transfer.amount))}</strong>
                          <small>
                            {new Date(transfer.created_at).toLocaleDateString(undefined, {
                              month: "short",
                              day: "numeric",
                            })}
                          </small>
                        </span>
                        <span className={`funding-status ${transferTone(transfer.status)}`}>
                          {transferStatusLabel(transfer.status)}
                        </span>
                        {isTransferCancelable(transfer) && (
                          <button
                            type="button"
                            className="funding-link"
                            disabled={isCanceling}
                            onClick={() =>
                              accountId &&
                              window.confirm(`Cancel the ${currency.format(Number(transfer.amount))} deposit?`) &&
                              cancelTransfer({ accountId, transferId: transfer.id })
                            }
                          >
                            Cancel
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </form>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};

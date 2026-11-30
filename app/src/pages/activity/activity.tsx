import { Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { dateTime, money, statusTone } from "../../components/account/account-format";
import { EmptyState, NoAccount, QueryState, Section, Segmented, StatusBadge, Tabs } from "../../components/account/account-ui";
import { OrderDetailSheet } from "../../components/account/order-detail-sheet";
import { OrdersTable } from "../../components/account/orders-table";
import { AddFundsSheet } from "../../components/funding/add-funds-sheet";
import { Button } from "../../components/ui/button";
import {
  getApiErrorMessage,
  useCancelAllOrdersMutation,
  useCancelTransferMutation,
  useGetOrdersQuery,
  useGetTransfersQuery,
  type BrokerActivitiesQuery,
  type BrokerOrdersQuery,
} from "../../redux/api/broker-api";
import { useBrokerAccount } from "../../redux/api/use-broker-account";
import { ActivityFeed } from "./activity-feed";

type TabId = "orders" | "activity" | "transfers";
type OrderStatus = NonNullable<BrokerOrdersQuery["status"]>;
type ActivityCategory = "all" | NonNullable<BrokerActivitiesQuery["category"]>;
type TransferDirection = "all" | "INCOMING" | "OUTGOING";

const OrdersTab = ({ accountId }: { accountId: string }) => {
  const [status, setStatus] = useState<OrderStatus>("all");
  const [symbolInput, setSymbolInput] = useState("");
  const [symbols, setSymbols] = useState("");
  const [selectedOrderId, setSelectedOrderId] = useState<string>();
  const { data: orders = [], isLoading, error } = useGetOrdersQuery({
    accountId,
    status,
    symbols: symbols || undefined,
    limit: 200,
  });
  const { data: openOrders = [] } = useGetOrdersQuery({ accountId, status: "open", limit: 500 });
  const [cancelAll, { isLoading: isCancelingAll, error: cancelAllError }] = useCancelAllOrdersMutation();

  const applySymbol = (event: FormEvent) => {
    event.preventDefault();
    setSymbols(symbolInput.trim().toUpperCase().replace(/\s+/g, ""));
  };

  return (
    <>
      <div className="account-filters">
        <Segmented
          label="Order status"
          value={status}
          onChange={setStatus}
          options={[
            { value: "all", label: "All" },
            { value: "open", label: "Open" },
            { value: "closed", label: "Closed" },
          ]}
        />
        <form onSubmit={applySymbol}>
          <input
            value={symbolInput}
            onChange={(event) => setSymbolInput(event.target.value)}
            onBlur={applySymbol}
            placeholder="Filter by symbol, e.g. AAPL"
            aria-label="Filter by symbol"
          />
        </form>
        {openOrders.length > 0 && (
          <Button
            variant="outline"
            size="sm"
            disabled={isCancelingAll}
            onClick={() =>
              window.confirm(`Cancel all ${openOrders.length} open orders?`) && cancelAll({ accountId })
            }
          >
            {isCancelingAll ? "Canceling…" : `Cancel ${openOrders.length} open`}
          </Button>
        )}
      </div>
      {cancelAllError && <p className="error-message" role="alert">{getApiErrorMessage(cancelAllError)}</p>}
      <QueryState isLoading={isLoading} error={error} loadingText="Loading orders…">
        <OrdersTable
          orders={orders}
          onSelect={setSelectedOrderId}
          emptyText={symbols ? `No ${status === "all" ? "" : status + " "}orders for ${symbols}.` : "No orders yet."}
        />
      </QueryState>
      <OrderDetailSheet
        accountId={accountId}
        orderId={selectedOrderId}
        onClose={() => setSelectedOrderId(undefined)}
        onOrderChange={setSelectedOrderId}
      />
    </>
  );
};

const TransfersTab = ({ accountId }: { accountId: string }) => {
  const [direction, setDirection] = useState<TransferDirection>("all");
  const [isAddFundsOpen, setIsAddFundsOpen] = useState(false);
  const { data: transfers = [], isLoading, error } = useGetTransfersQuery({
    accountId,
    direction: direction === "all" ? undefined : direction,
    limit: 100,
  });
  const [cancelTransfer, { isLoading: isCanceling, error: cancelError }] = useCancelTransferMutation();

  return (
    <>
      <div className="account-filters">
        <Segmented
          label="Transfer direction"
          value={direction}
          onChange={setDirection}
          options={[
            { value: "all", label: "All" },
            { value: "INCOMING", label: "Deposits" },
            { value: "OUTGOING", label: "Withdrawals" },
          ]}
        />
        <Button size="sm" className="account-primary" onClick={() => setIsAddFundsOpen(true)}>
          <Plus /> Add funds
        </Button>
      </div>
      {cancelError && <p className="error-message" role="alert">{getApiErrorMessage(cancelError)}</p>}
      <QueryState isLoading={isLoading} error={error} loadingText="Loading transfers…">
        {transfers.length === 0 ? (
          <EmptyState>No transfers yet.</EmptyState>
        ) : (
          <div className="account-table-wrap">
            <table className="account-table">
              <thead>
                <tr>
                  <th>Created</th>
                  <th>Direction</th>
                  <th>Method</th>
                  <th className="num">Amount</th>
                  <th>Status</th>
                  <th>Updated</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {transfers.map((transfer) => (
                  <tr key={transfer.id}>
                    <td>{dateTime(transfer.created_at)}</td>
                    <td>{transfer.direction === "INCOMING" ? "Deposit" : "Withdrawal"}</td>
                    <td>{transfer.type.toUpperCase()}</td>
                    <td className={`num ${transfer.direction === "INCOMING" ? "positive" : "negative"}-text`}>
                      {transfer.direction === "INCOMING" ? "+" : "−"}
                      {money(transfer.amount)}
                    </td>
                    <td className="wrap">
                      <StatusBadge status={transfer.status} />
                      {transfer.reason && <small>{transfer.reason}</small>}
                    </td>
                    <td>{dateTime(transfer.updated_at)}</td>
                    <td>
                      {(transfer.status === "QUEUED" || transfer.status === "APPROVAL_PENDING") && (
                        <button
                          type="button"
                          className="account-link danger"
                          disabled={isCanceling}
                          onClick={() =>
                            window.confirm(`Cancel this ${money(transfer.amount)} transfer?`) &&
                            cancelTransfer({ accountId, transferId: transfer.id })
                          }
                        >
                          Cancel
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </QueryState>
      <AddFundsSheet open={isAddFundsOpen} onOpenChange={setIsAddFundsOpen} />
    </>
  );
};

export default function Activity() {
  const { accountId, isLoading } = useBrokerAccount();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = (["orders", "activity", "transfers"] as const).find((t) => t === searchParams.get("tab")) ?? "orders";
  const [category, setCategory] = useState<ActivityCategory>("all");
  const { data: openOrders = [] } = useGetOrdersQuery(
    { accountId: accountId ?? "", status: "open", limit: 500 },
    { skip: !accountId },
  );
  const { data: transfers = [] } = useGetTransfersQuery(
    { accountId: accountId ?? "", limit: 100 },
    { skip: !accountId },
  );
  const pendingTransfers = transfers.filter((t) => statusTone(t.status) === "pending").length;

  if (isLoading) return <div className="auth-loading">Loading your activity…</div>;
  if (!accountId) return <NoAccount />;

  const setTab = (next: TabId) => setSearchParams(next === "orders" ? {} : { tab: next }, { replace: true });

  return (
    <div className="page-wrap account-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Account</p>
          <h1>Activity</h1>
          <p className="subheading">Orders, trades, dividends, fees and money movement for your account.</p>
        </div>
      </div>

      <Section title={tab === "orders" ? "Orders" : tab === "activity" ? "Account activity" : "Transfers"}>
        <Tabs<TabId>
          label="Activity sections"
          value={tab}
          onChange={setTab}
          tabs={[
            { value: "orders", label: "Orders", count: openOrders.length || undefined },
            { value: "activity", label: "Account activity" },
            { value: "transfers", label: "Transfers", count: pendingTransfers || undefined },
          ]}
        />

        {tab === "orders" && <OrdersTab accountId={accountId} />}

        {tab === "activity" && (
          <>
            <div className="account-filters">
              <Segmented
                label="Activity category"
                value={category}
                onChange={setCategory}
                options={[
                  { value: "all", label: "All" },
                  { value: "trade_activity", label: "Trades" },
                  { value: "non_trade_activity", label: "Cash, dividends & fees" },
                ]}
              />
            </div>
            <ActivityFeed
              key={category}
              accountId={accountId}
              category={category === "all" ? undefined : category}
            />
          </>
        )}

        {tab === "transfers" && <TransfersTab accountId={accountId} />}
      </Section>
      <p className="account-muted" style={{ marginTop: 12 }}>
        Times are shown in your local time zone.
      </p>
    </div>
  );
}

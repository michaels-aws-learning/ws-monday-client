import { ArrowLeft, ExternalLink } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { labelize, money, quantity, signedMoney, signedPercent, tone } from "../../components/account/account-format";
import { DetailList, NoAccount, QueryState, Section, Segmented } from "../../components/account/account-ui";
import { OrderDetailSheet } from "../../components/account/order-detail-sheet";
import { OrdersTable } from "../../components/account/orders-table";
import { Button } from "../../components/ui/button";
import {
  getApiErrorMessage,
  useClosePositionMutation,
  useGetOrdersQuery,
  useGetPositionQuery,
  type BrokerOrder,
  type BrokerPosition,
} from "../../redux/api/broker-api";
import { useBrokerAccount } from "../../redux/api/use-broker-account";

type CloseMode = "all" | "percentage" | "qty";

const ClosePositionForm = ({
  accountId,
  position,
  onClosed,
}: {
  accountId: string;
  position: BrokerPosition;
  onClosed: (order: BrokerOrder, isFullClose: boolean) => void;
}) => {
  const [mode, setMode] = useState<CloseMode>("all");
  const [value, setValue] = useState("");
  const [inputError, setInputError] = useState<string>();
  const [closePosition, { isLoading, error }] = useClosePositionMutation();
  const available = Number(position.qty_available);
  const isShort = position.side === "short";

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const amount = Number(value);
    if (mode === "percentage" && !(amount > 0 && amount <= 100))
      return setInputError("Enter a percentage between 0 and 100.");
    if (mode === "qty" && !(amount > 0 && amount <= Math.abs(available)))
      return setInputError(`Enter up to ${quantity(Math.abs(available))} shares.`);
    setInputError(undefined);

    const description =
      mode === "all"
        ? `${isShort ? "cover" : "sell"} your entire ${position.symbol} position`
        : mode === "percentage"
          ? `${isShort ? "cover" : "sell"} ${amount}% of your ${position.symbol} position`
          : `${isShort ? "cover" : "sell"} ${quantity(amount)} ${position.symbol} shares`;
    if (!window.confirm(`This places a market order to ${description}. Continue?`)) return;

    try {
      const order = await closePosition({
        accountId,
        symbol: position.symbol,
        ...(mode === "percentage" ? { percentage: String(amount) } : {}),
        ...(mode === "qty" ? { qty: String(amount) } : {}),
      }).unwrap();
      onClosed(order, mode === "all" || (mode === "percentage" && amount === 100));
    } catch {
      // Shown below.
    }
  };

  return (
    <form className="account-form" onSubmit={submit}>
      <Segmented
        label="How much to close"
        value={mode}
        onChange={(next) => {
          setMode(next);
          setValue("");
          setInputError(undefined);
        }}
        options={[
          { value: "all", label: "Entire position" },
          { value: "percentage", label: "Percent" },
          { value: "qty", label: "Shares" },
        ]}
      />
      {mode !== "all" && (
        <label className="account-field" style={{ marginTop: 12 }}>
          {mode === "percentage" ? "Percent of position" : `Shares (${quantity(Math.abs(available))} available)`}
          <input
            value={value}
            onChange={(event) => setValue(event.target.value.replace(/[^\d.]/g, ""))}
            inputMode="decimal"
            placeholder={mode === "percentage" ? "50" : "1"}
            aria-invalid={Boolean(inputError)}
          />
        </label>
      )}
      {inputError && <p className="error-message" role="alert">{inputError}</p>}
      {error && <p className="error-message" role="alert">{getApiErrorMessage(error)}</p>}
      <div className="account-form-footer">
        <span className="account-muted">Closes at the market price. Orders outside market hours queue for the open.</span>
        <Button type="submit" variant="destructive" disabled={isLoading || available === 0}>
          {isLoading ? "Placing order…" : isShort ? "Cover position" : "Sell position"}
        </Button>
      </div>
    </form>
  );
};

export default function PositionDetail() {
  const { symbol = "" } = useParams();
  const navigate = useNavigate();
  const upperSymbol = symbol.toUpperCase();
  const { accountId, isLoading: isLoadingAccount } = useBrokerAccount();
  const skip = !accountId;
  const positionQuery = useGetPositionQuery({ accountId: accountId ?? "", symbol: upperSymbol }, { skip });
  const ordersQuery = useGetOrdersQuery(
    { accountId: accountId ?? "", symbols: upperSymbol, status: "all", limit: 100 },
    { skip },
  );
  const [selectedOrderId, setSelectedOrderId] = useState<string>();
  const [closeMessage, setCloseMessage] = useState<string>();

  if (isLoadingAccount) return <div className="auth-loading">Loading position…</div>;
  if (!accountId) return <NoAccount />;

  const position = positionQuery.data;
  const notHeld =
    positionQuery.error && "status" in positionQuery.error && positionQuery.error.status === 404;

  return (
    <div className="page-wrap account-page">
      <div className="page-heading">
        <div>
          <button type="button" className="account-link" onClick={() => navigate("/portfolio")}>
            <ArrowLeft size={12} /> Portfolio
          </button>
          <p className="eyebrow" style={{ marginTop: 14 }}>Position</p>
          <h1>{upperSymbol}</h1>
          {position && (
            <div className="account-heading-meta">
              <span>{position.exchange}</span>
              <span>·</span>
              <span>{labelize(position.side)}</span>
              <span>·</span>
              <span>{labelize(position.asset_class)}</span>
            </div>
          )}
        </div>
        <Link to={`/markets/${upperSymbol}`} className="account-link">
          Market details <ExternalLink size={12} />
        </Link>
      </div>

      {closeMessage && <p className="account-success" role="status" style={{ marginBottom: 13 }}>{closeMessage}</p>}

      {notHeld ? (
        <Section title="No open position">
          <p className="account-muted">You don't currently hold {upperSymbol}.</p>
        </Section>
      ) : (
        <QueryState isLoading={positionQuery.isLoading} error={positionQuery.error} loadingText="Loading position…">
          {position && (
            <>
              <div className="account-figures">
                <div className="account-figure highlight">
                  <span>Market value</span>
                  <strong>{money(position.market_value)}</strong>
                  <small>{quantity(position.qty)} shares @ {money(position.current_price)}</small>
                </div>
                <div className="account-figure">
                  <span>Today</span>
                  <strong className={`${tone(position.unrealized_intraday_pl)}-text`}>
                    {signedMoney(position.unrealized_intraday_pl)}
                  </strong>
                  <small>{signedPercent(position.unrealized_intraday_plpc)}</small>
                </div>
                <div className="account-figure">
                  <span>Total return</span>
                  <strong className={`${tone(position.unrealized_pl)}-text`}>{signedMoney(position.unrealized_pl)}</strong>
                  <small>{signedPercent(position.unrealized_plpc)}</small>
                </div>
                <div className="account-figure">
                  <span>Cost basis</span>
                  <strong>{money(position.cost_basis)}</strong>
                  <small>Avg. {money(position.avg_entry_price)} per share</small>
                </div>
              </div>

              <div className="account-grid">
                <Section eyebrow="Holding" title="Position details">
                  <DetailList
                    columns={1}
                    items={[
                      { label: "Quantity", value: quantity(position.qty) },
                      { label: "Available to sell", value: quantity(position.qty_available), hint: "Shares not already committed to open orders." },
                      { label: "Side", value: labelize(position.side) },
                      { label: "Average entry price", value: money(position.avg_entry_price) },
                      { label: "Current price", value: money(position.current_price) },
                      { label: "Previous close", value: money(position.lastday_price) },
                      { label: "Change today", value: <span className={`${tone(position.change_today)}-text`}>{signedPercent(position.change_today)}</span> },
                      { label: "Cost basis", value: money(position.cost_basis) },
                      { label: "Market value", value: money(position.market_value) },
                      { label: "Unrealized P/L", value: <span className={`${tone(position.unrealized_pl)}-text`}>{signedMoney(position.unrealized_pl)} ({signedPercent(position.unrealized_plpc)})</span> },
                      { label: "Today's P/L", value: <span className={`${tone(position.unrealized_intraday_pl)}-text`}>{signedMoney(position.unrealized_intraday_pl)} ({signedPercent(position.unrealized_intraday_plpc)})</span> },
                    ]}
                  />
                </Section>
                <Section eyebrow="Trade" title={position.side === "short" ? "Cover position" : "Sell position"}>
                  <ClosePositionForm
                    accountId={accountId}
                    position={position}
                    onClosed={(order, isFullClose) => {
                      setCloseMessage(
                        `Order placed to ${order.side} ${order.qty ? quantity(order.qty) : ""} ${order.symbol} (${labelize(order.status)}).`,
                      );
                      setSelectedOrderId(order.id);
                      if (isFullClose) void positionQuery.refetch();
                    }}
                  />
                </Section>
              </div>
            </>
          )}
        </QueryState>
      )}

      <div style={{ marginTop: 13 }}>
        <Section eyebrow="History" title={`${upperSymbol} orders`}>
          <QueryState isLoading={ordersQuery.isLoading} error={ordersQuery.error} loadingText="Loading orders…">
            <OrdersTable
              orders={ordersQuery.data ?? []}
              onSelect={setSelectedOrderId}
              hideSymbol
              emptyText={`No ${upperSymbol} orders yet.`}
            />
          </QueryState>
        </Section>
      </div>

      <OrderDetailSheet
        accountId={accountId}
        orderId={selectedOrderId}
        onClose={() => setSelectedOrderId(undefined)}
        onOrderChange={setSelectedOrderId}
      />
    </div>
  );
}

import { MoreHorizontal } from "lucide-react";
import {
  getApiErrorMessage,
  useGetPortfolioHistoryQuery,
  useGetPositionsQuery,
  useGetTradingAccountQuery,
} from "../../../redux/api/broker-api";
import { useBrokerAccount } from "../../../redux/api/use-broker-account";
import { Button } from "../../ui/button";

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

export const SummaryCards = () => {
  const {
    account,
    isLoading: isLoadingAccount,
    error: accountError,
  } = useBrokerAccount();
  const {
    data: positions = [],
    isLoading: isLoadingPositions,
    error: positionsError,
  } = useGetPositionsQuery(account?.id ?? "", { skip: !account?.id });
  const {
    data: tradingAccount,
    isLoading: isLoadingTradingAccount,
    error: tradingAccountError,
  } = useGetTradingAccountQuery(account?.id ?? "", { skip: !account?.id });
  const { data: history, error: historyError } = useGetPortfolioHistoryQuery(
    { accountId: account?.id ?? "", period: "1W" },
    { skip: !account?.id },
  );

  if (isLoadingAccount || isLoadingPositions || isLoadingTradingAccount)
    return <p role="status">Loading portfolio summary...</p>;
  if (accountError || positionsError || tradingAccountError)
    return (
      <p className="error-message" role="alert">
        {getApiErrorMessage(accountError ?? positionsError ?? tradingAccountError)}
      </p>
    );
  if (!account) return <p>No brokerage account is available.</p>;
  if (!tradingAccount) return <p>Account balances are unavailable.</p>;

  const portfolioValue = Number(tradingAccount.equity);
  const investedValue = positions.reduce(
    (total, position) => total + Number(position.market_value),
    0,
  );
  const cashValue = Number(tradingAccount.cash);
  const dayChange = positions.reduce(
    (total, position) => total + Number(position.unrealized_intraday_pl),
    0,
  );
  const totalReturn = positions.reduce(
    (total, position) => total + Number(position.unrealized_pl),
    0,
  );
  const dayChangeBase = portfolioValue - dayChange;
  const returnBase = investedValue - totalReturn;
  const equityValues =
    history?.equity.filter(
      (value): value is number => value !== null && Number.isFinite(value),
    ) ?? [];
  const minimumEquity = Math.min(...equityValues);
  const maximumEquity = Math.max(...equityValues);
  const chartPoints = equityValues
    .map((value, index) => {
      const x =
        equityValues.length > 1
          ? (index / (equityValues.length - 1)) * 600
          : 300;
      const valueRange = maximumEquity - minimumEquity;
      const y =
        100 -
        (valueRange > 0 ? (value - minimumEquity) / valueRange : 0.5) * 80;
      return `${x},${y}`;
    })
    .join(" ");
  const allocation = positions.reduce<Map<string, number>>((groups, position) => {
    groups.set(
      position.asset_class,
      (groups.get(position.asset_class) ?? 0) +
        Number(position.market_value),
    );
    return groups;
  }, new Map());

  return (
    <section className="summary-grid">
      <div className="balance-card">
        <div className="card-topline">
          <span>Total portfolio value</span>
          <Button className="tiny-icon" aria-label="Portfolio options" disabled>
            <MoreHorizontal />
          </Button>
        </div>
        <div className="balance">{currency.format(portfolioValue)}</div>
        <div className="balance-change">
          <span>{dayChange >= 0 ? "↗" : "↘"}</span>
          {currency.format(dayChange)}
          <span>today</span>
        </div>
        <div className="balance-chart">
          <div className="chart-labels">
            <span>Broker equity history</span>
            <span>1W</span>
          </div>
          {historyError ? (
            <p className="error-message" role="alert">
              {getApiErrorMessage(historyError)}
            </p>
          ) : chartPoints ? (
            <svg viewBox="0 0 600 116" preserveAspectRatio="none" aria-hidden="true">
              <polyline className="chart-line" points={chartPoints} />
            </svg>
          ) : (
            <p>Portfolio history is unavailable.</p>
          )}
        </div>
      </div>
      <div className="metric-card">
        <span>Today&apos;s return</span>
        <strong className={dayChange >= 0 ? "positive-text" : "negative-text"}>
          {currency.format(dayChange)}
        </strong>
        <small>
          {dayChangeBase > 0
            ? `${((dayChange / dayChangeBase) * 100).toFixed(2)}%`
            : "—"}
        </small>
        <div className="metric-rule" />
        <span>Unrealized return</span>
        <strong className={totalReturn >= 0 ? "positive-text" : "negative-text"}>
          {currency.format(totalReturn)}
        </strong>
        <small>
          {returnBase > 0
            ? `${((totalReturn / returnBase) * 100).toFixed(2)}%`
            : "—"}
        </small>
      </div>
      <div className="allocation-card">
        <div className="card-topline">
          <span>Portfolio allocation</span>
          <Button className="tiny-icon" aria-label="Allocation options" disabled>
            <MoreHorizontal />
          </Button>
        </div>
        <div className="donut-wrap">
          <div className="donut">
            <div>
              <strong>{positions.length}</strong>
              <span>assets</span>
            </div>
          </div>
          <div className="legend">
            {[...allocation.entries()].map(([assetClass, value], index) => (
              <span key={assetClass}>
                <i className={["legend-stock", "legend-etf", "legend-cash"][index % 3]} />
                {assetClass}
                <b>
                  {portfolioValue > 0
                    ? `${((value / portfolioValue) * 100).toFixed(1)}%`
                    : "—"}
                </b>
              </span>
            ))}
            <span>
              <i className="legend-cash" /> Cash <b>{currency.format(cashValue)}</b>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};

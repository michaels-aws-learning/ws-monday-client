import { ArrowDownRight, ArrowUpRight, Info, TrendingUp } from "lucide-react";
import {
  getApiErrorMessage,
  type BrokerPortfolioHistory,
  type BrokerPosition,
} from "../../redux/api/broker-api";
import { Button } from "../ui/button";

export type PortfolioPerformanceProps = {
  positions: BrokerPosition[];
  history?: BrokerPortfolioHistory;
  historyError?: unknown;
  compact?: boolean;
};

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

export function PortfolioPerformance({
  positions,
  history,
  historyError,
  compact = false,
}: PortfolioPerformanceProps) {
  const todayChange = positions.reduce(
    (total, position) => total + Number(position.unrealized_intraday_pl),
    0,
  );
  const totalReturn = positions.reduce(
    (total, position) => total + Number(position.unrealized_pl),
    0,
  );
  const todayPositive = todayChange >= 0;
  const returnPositive = totalReturn >= 0;
  const drivers = [...positions].sort(
    (left, right) =>
      Math.abs(Number(right.unrealized_intraday_pl)) -
      Math.abs(Number(left.unrealized_intraday_pl)),
  );
  const equityValues =
    history?.equity.filter(
      (value): value is number => value !== null && Number.isFinite(value),
    ) ?? [];
  const minimumEquity = Math.min(...equityValues);
  const maximumEquity = Math.max(...equityValues);
  const equityPoints = equityValues
    .map((value, index) => {
      const x =
        equityValues.length > 1
          ? (index / (equityValues.length - 1)) * 600
          : 300;
      const valueRange = maximumEquity - minimumEquity;
      const y =
        80 -
        (valueRange > 0 ? (value - minimumEquity) / valueRange : 0.5) * 70;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <section
      className={
        compact ? "portfolio-performance compact" : "portfolio-performance"
      }
      aria-labelledby="portfolio-performance-title"
    >
      <div className="portfolio-performance-header">
        <div>
          <p className="eyebrow">Portfolio performance</p>
          <h2 id="portfolio-performance-title">Position returns</h2>
        </div>
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label="About portfolio attribution"
          title="Returns reflect the positions returned by your broker."
        >
          <Info />
        </Button>
      </div>

      <div className="performance-total">
        <div>
          <span className="performance-label">Today&apos;s change</span>
          <strong>{currency.format(todayChange)}</strong>
          <span
            className={todayPositive ? "market-positive" : "market-negative"}
          >
            {todayPositive ? <ArrowUpRight /> : <ArrowDownRight />}
            {positions.length} positions
          </span>
        </div>
        <div className="performance-total-return">
          <span className="performance-label">Unrealized return</span>
          <strong>{currency.format(totalReturn)}</strong>
          <span
            className={returnPositive ? "market-positive" : "market-negative"}
          >
            Based on open positions
          </span>
        </div>
      </div>

      <div className="performance-history">
        <span>Account equity history</span>
        {historyError ? (
          <p role="alert" className="error-message">
            {getApiErrorMessage(historyError)}
          </p>
        ) : equityPoints ? (
          <svg
            viewBox="0 0 600 90"
            preserveAspectRatio="none"
            role="img"
            aria-label="Portfolio equity history"
          >
            <polyline points={equityPoints} />
          </svg>
        ) : (
          <p>No portfolio history is available for this period.</p>
        )}
      </div>

      <div className="performance-explanation">
        <div className="performance-explanation-icon">
          <TrendingUp />
        </div>
        <div>
          <strong>Position-level performance</strong>
          <p>
            Daily and total returns are calculated from current broker position
            data.
          </p>
        </div>
      </div>

      {!compact && (
        <div className="performance-drivers">
          <div className="performance-drivers-heading">
            <span>Positions</span>
            <span>Today</span>
          </div>
          {drivers.map((position) => {
            const change = Number(position.unrealized_intraday_pl);
            const positive = change >= 0;
            const ChangeIcon = positive ? ArrowUpRight : ArrowDownRight;
            return (
              <div className="performance-driver" key={position.asset_id}>
                <div className="driver-symbol">{position.symbol.slice(0, 1)}</div>
                <div className="driver-copy">
                  <strong>{position.symbol}</strong>
                  <span>{position.exchange}</span>
                </div>
                <div
                  className={
                    positive
                      ? "driver-impact market-positive"
                      : "driver-impact market-negative"
                  }
                >
                  <strong>{currency.format(change)}</strong>
                  <span>
                    <ChangeIcon />
                    {(Number(position.unrealized_intraday_plpc) * 100).toFixed(2)}%
                  </span>
                </div>
              </div>
            );
          })}
          {drivers.length === 0 && <p>No open positions to report.</p>}
        </div>
      )}

      <div className="performance-footnote">
        <span>Values are provided by the broker&apos;s positions endpoint.</span>
        <Button variant="link" size="xs" disabled>
          View activity
        </Button>
      </div>
    </section>
  );
}

import { useAuth0 } from "@auth0/auth0-react";
import { useState } from "react";
import {
  CalendarDays,
  ChevronDown,
  PieChart,
  WalletCards,
} from "lucide-react";
import { getApiErrorMessage } from "../../redux/api/broker-api";
import {
  useGetTradingAccountQuery,
  useGetPortfolioHistoryQuery,
  useGetPositionsQuery,
} from "../../redux/api/broker-api";
import { useBrokerAccount } from "../../redux/api/use-broker-account";
import { Button } from "../../components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
import NotAuthenticated from "../no-auth/not-authenticated";
import { PortfolioAssetsTable } from "../../components/portfolio/portfolio-assets-table";
import { PortfolioPerformance } from "../../components/portfolio/portfolio-performance";
import { PlanBanner } from "../plan/plan-banner";
import "./portfolio.css";
import "./portfolio-table.css";
import "./portfolio-asset-link.css";

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

export default function Portfolio() {
  const { isLoading, isAuthenticated, error } = useAuth0();
  const [period, setPeriod] = useState("1D");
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
  const {
    data: portfolioHistory,
    error: portfolioHistoryError,
  } = useGetPortfolioHistoryQuery(
    { accountId: account?.id ?? "", period },
    { skip: !account?.id },
  );

  if (isLoading)
    return <div className="auth-loading">Loading your workspace...</div>;
  if (!isAuthenticated) return <NotAuthenticated />;
  if (error)
    return <div className="auth-loading error-message">{error.message}</div>;
  if (isLoadingAccount)
    return <div className="auth-loading">Loading brokerage account...</div>;
  if (accountError)
    return (
      <div className="auth-loading error-message" role="alert">
        {getApiErrorMessage(accountError)}
      </div>
    );
  if (!account)
    return (
      <div className="auth-loading">
        No brokerage account is available for this user.
      </div>
    );
  if (isLoadingTradingAccount)
    return <div className="auth-loading">Loading account balances...</div>;
  if (tradingAccountError)
    return (
      <div className="auth-loading error-message" role="alert">
        {getApiErrorMessage(tradingAccountError)}
      </div>
    );
  if (!tradingAccount)
    return <div className="auth-loading">Account balances are unavailable.</div>;
  if (isLoadingPositions)
    return <div className="auth-loading">Loading positions...</div>;
  if (positionsError)
    return (
      <div className="auth-loading error-message" role="alert">
        {getApiErrorMessage(positionsError)}
      </div>
    );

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
  const dayChangeBase = portfolioValue - dayChange;
  const dayChangePercent =
    dayChangeBase > 0
      ? `${((dayChange / dayChangeBase) * 100).toFixed(2)}%`
      : "—";
  const summaryMetrics = [
    {
      label: "Total portfolio value",
      value: currency.format(portfolioValue),
      detail: `${dayChange >= 0 ? "+" : ""}${currency.format(dayChange)} today (${dayChangePercent})`,
      icon: WalletCards,
    },
    {
      label: "Invested capital",
      value: currency.format(investedValue),
      detail:
        portfolioValue > 0
          ? `${((investedValue / portfolioValue) * 100).toFixed(1)}% of portfolio`
          : "—",
      icon: PieChart,
    },
    {
      label: "Cash available",
      value: currency.format(cashValue),
      detail: "Broker-reported cash balance",
      icon: CalendarDays,
    },
  ];
  const groupedAllocations = positions.reduce<Map<string, number>>(
    (groups, position) => {
      groups.set(
        position.asset_class,
        (groups.get(position.asset_class) ?? 0) +
          Number(position.market_value),
      );
      return groups;
    },
    new Map(),
  );

  return (
    <main className="portfolio-page">
      <div className="portfolio-heading">
        <div>
          <p className="eyebrow">Your investments</p>
          <h1>Portfolio</h1>
          <p className="portfolio-subheading">
            Track your holdings and understand what is moving your money.
          </p>
        </div>
        <div className="portfolio-heading-actions">
          <Select
            value={period}
            onValueChange={(value) => value && setPeriod(value)}
          >
            <SelectTrigger className="portfolio-period-select" size="sm">
              <CalendarDays />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1D">Today</SelectItem>
              <SelectItem value="1W">This week</SelectItem>
              <SelectItem value="1M">This month</SelectItem>
              <SelectItem value="1A">This year</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" className="portfolio-date">
            <CalendarDays />
            {new Date().toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
            <ChevronDown />
          </Button>
        </div>
      </div>
      <PlanBanner accountId={account.id} />
      <section
        className="portfolio-summary-grid"
        aria-label="Portfolio summary"
      >
        {summaryMetrics.map(({ label, value, detail, icon: Icon }) => (
          <div className="portfolio-summary-card" key={label}>
            <div className="summary-card-icon">
              <Icon />
            </div>
            <span>{label}</span>
            <strong>{value}</strong>
            <small className={label.startsWith("Cash") ? "summary-muted" : "market-positive"}>
              {detail}
            </small>
          </div>
        ))}
      </section>
      <div className="portfolio-content-grid">
        <PortfolioPerformance
          positions={positions}
          history={portfolioHistory}
          historyError={portfolioHistoryError}
        />
        <section className="allocation-panel panel">
          <div className="portfolio-section-heading">
            <div>
              <p className="eyebrow">Diversification</p>
              <h2>Allocation</h2>
            </div>
          </div>
          <div className="allocation-visual">
            <div className="allocation-donut">
              <div>
                <strong>{positions.length}</strong>
                <span>assets</span>
              </div>
            </div>
            <div className="allocation-legend">
              {[...groupedAllocations.entries()].map(([assetClass, value], index) => (
                <span key={assetClass}>
                  <i className={["allocation-stock", "allocation-index", "allocation-cyclical"][index % 3]} />
                  {assetClass}
                  <b>
                    {portfolioValue > 0
                      ? `${((value / portfolioValue) * 100).toFixed(1)}%`
                      : "—"}
                  </b>
                </span>
              ))}
              <span>
                <i className="allocation-cash" /> Cash
                <b>
                  {portfolioValue > 0
                    ? `${((cashValue / portfolioValue) * 100).toFixed(1)}%`
                    : "—"}
                </b>
              </span>
            </div>
          </div>
          <div className="allocation-note">
            Allocation is based on current position market values and the
            broker-reported cash balance.
          </div>
        </section>
      </div>
      <PortfolioAssetsTable
        positions={positions}
        portfolioValue={portfolioValue}
        cashValue={cashValue}
      />
    </main>
  );
}
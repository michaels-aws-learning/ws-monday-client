import { ChevronRight, MoreHorizontal } from "lucide-react";
import { Link } from "react-router-dom";
import {
  getApiErrorMessage,
  useGetPositionsQuery,
  useGetTradingAccountQuery,
} from "../../../redux/api/broker-api";
import { useBrokerAccount } from "../../../redux/api/use-broker-account";
import { Button } from "../../ui/button";

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

export const PortfolioCard = () => {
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
  const cashValue = Number(tradingAccount?.cash ?? 0);
  const error = accountError ?? positionsError ?? tradingAccountError;
  const isLoading =
    isLoadingAccount || isLoadingPositions || isLoadingTradingAccount;

  return (
    <section className="panel positions-panel">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">Your investments</p>
          <h2>Portfolio</h2>
        </div>
        <Button className="view-all" render={<Link to="/portfolio" />}>
          View all <ChevronRight />
        </Button>
      </div>
      {isLoading ? (
        <p role="status">Loading positions...</p>
      ) : error ? (
        <p className="error-message" role="alert">{getApiErrorMessage(error)}</p>
      ) : !account ? (
        <p>No brokerage account is available.</p>
      ) : positions.length ? (
        <div className="position-list">
          {positions.slice(0, 3).map((position) => {
            const change = Number(position.unrealized_intraday_pl);
            return (
              <div className="position-row" key={position.asset_id}>
                <div className="ticker-icon">{position.symbol[0]}</div>
                <div className="position-name">
                  <strong>{position.symbol}</strong>
                  <span>{Number(position.qty).toLocaleString()} shares</span>
                </div>
                <div className="sparkline" aria-hidden="true">
                  {change >= 0 ? "↗" : "↘"}
                </div>
                <div className="position-value">
                  <strong>{currency.format(Number(position.market_value))}</strong>
                  <span className={change >= 0 ? "positive-text" : "negative-text"}>
                    {currency.format(change)}
                  </span>
                </div>
                <Button className="row-menu" aria-label={`${position.symbol} options`} disabled>
                  <MoreHorizontal />
                </Button>
              </div>
            );
          })}
        </div>
      ) : (
        <p>No open positions.</p>
      )}
      <div className="cash-row">
        <div className="ticker-icon cash-icon">$</div>
        <div className="position-name">
          <strong>Estimated cash</strong>
          <span>Equity less open position value</span>
        </div>
        <div className="position-value">
          <strong>{currency.format(cashValue)}</strong>
        </div>
      </div>
    </section>
  );
};

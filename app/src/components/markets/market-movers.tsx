import { Link } from "react-router-dom";
import { getApiErrorMessage } from "../../redux/api/broker-api";
import {
  useGetMostActivesQuery,
  useGetMoversQuery,
  type Mover,
} from "../../redux/api/market-data-api";
import {
  formatCompact,
  formatPercent,
  formatPrice,
} from "../../pages/markets/market-data";
import "./market-widgets.css";

const MOVER_COUNT = 5;

const MoverList = ({ movers }: { movers: Mover[] }) => (
  <ol>
    {movers.slice(0, MOVER_COUNT).map((mover) => (
      <li key={mover.symbol}>
        <Link to={`/markets/${mover.symbol}`}>
          <strong>{mover.symbol}</strong>
          <span>{formatPrice(mover.price)}</span>
          <b className={mover.percent_change >= 0 ? "market-positive" : "market-negative"}>
            {formatPercent(mover.percent_change)}
          </b>
        </Link>
      </li>
    ))}
  </ol>
);

export const MarketMovers = () => {
  const movers = useGetMoversQuery(MOVER_COUNT);
  const actives = useGetMostActivesQuery({ by: "volume", top: MOVER_COUNT });

  const status = (query: { isLoading: boolean; error?: unknown }, empty: boolean) =>
    query.isLoading ? (
      <p className="market-list-status" role="status">Loading...</p>
    ) : query.error ? (
      <p className="market-list-status error-message" role="alert">
        {getApiErrorMessage(query.error)}
      </p>
    ) : empty ? (
      <p className="market-list-status">No data yet today.</p>
    ) : null;

  return (
    <section className="market-lists" aria-label="Market movers">
      <div className="market-list">
        <p className="eyebrow">Screener</p>
        <h3>Top gainers</h3>
        {status(movers, !movers.data?.gainers.length) ?? (
          <MoverList movers={movers.data?.gainers ?? []} />
        )}
      </div>
      <div className="market-list">
        <p className="eyebrow">Screener</p>
        <h3>Top losers</h3>
        {status(movers, !movers.data?.losers.length) ?? (
          <MoverList movers={movers.data?.losers ?? []} />
        )}
      </div>
      <div className="market-list">
        <p className="eyebrow">By volume</p>
        <h3>Most active</h3>
        {status(actives, !actives.data?.most_actives.length) ?? (
          <ol>
            {actives.data?.most_actives.map((active) => (
              <li key={active.symbol}>
                <Link to={`/markets/${active.symbol}`}>
                  <strong>{active.symbol}</strong>
                  <span>{formatCompact(active.volume)} vol</span>
                  <span>{formatCompact(active.trade_count)} trades</span>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
};

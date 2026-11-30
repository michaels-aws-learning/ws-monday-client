import { Link } from "react-router-dom";
import {
  getApiErrorMessage,
  useGetWatchlistQuery,
  useGetWatchlistsQuery,
} from "../../../redux/api/broker-api";
import { useBrokerAccount } from "../../../redux/api/use-broker-account";
import { useGetStockSnapshotsQuery } from "../../../redux/api/market-data-api";
import {
  formatPercent,
  formatPrice,
  getSnapshotQuote,
} from "../../../pages/markets/market-data";
import { useMemo } from "react";
import { Button } from "../../ui/button";

export const WatchlistCard = () => {
  const {
    accountId,
    isLoading: isLoadingAccount,
    error: accountError,
  } = useBrokerAccount();
  const {
    data: watchlists = [],
    isLoading: isLoadingWatchlists,
    error: watchlistsError,
  } = useGetWatchlistsQuery(accountId ?? "", { skip: !accountId });
  const watchlistSummary = watchlists[0];
  const {
    data: watchlist,
    isLoading: isLoadingWatchlist,
    error: watchlistError,
  } = useGetWatchlistQuery(
    {
      accountId: accountId ?? "",
      watchlistId: watchlistSummary?.id ?? "",
    },
    { skip: !accountId || !watchlistSummary },
  );
  const previewSymbols = useMemo(
    () => watchlist?.assets.slice(0, 3).map((asset) => asset.symbol) ?? [],
    [watchlist],
  );
  const { data: snapshots } = useGetStockSnapshotsQuery(previewSymbols, {
    skip: previewSymbols.length === 0,
    pollingInterval: 60_000,
  });
  const quotes = useMemo(
    () =>
      Object.fromEntries(
        previewSymbols.map((symbol) => [symbol, getSnapshotQuote(snapshots?.[symbol])]),
      ),
    [previewSymbols, snapshots],
  );
  const error = accountError ?? watchlistsError ?? watchlistError;
  const isLoading =
    isLoadingAccount || isLoadingWatchlists || isLoadingWatchlist;

  return (
    <section className="panel watchlist-panel">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">Keep an eye on</p>
          <h2>Watchlist</h2>
        </div>
        <Button
          className="plus-icon"
          aria-label="Manage watchlist"
          render={<Link to="/watchlist" />}
        >
          +
        </Button>
      </div>
      {isLoading ? (
        <p role="status">Loading watchlist...</p>
      ) : error ? (
        <p className="error-message" role="alert">{getApiErrorMessage(error)}</p>
      ) : watchlist?.assets.length ? (
        <div className="watchlist">
          {watchlist.assets.slice(0, 3).map((asset) => (
            <Link
              className="watch-row"
              key={asset.id}
              to={`/markets/${asset.symbol}`}
            >
              <span className="star-icon" aria-hidden="true">★</span>
              <div className="watch-name">
                <strong>{asset.symbol}</strong>
                <span>{asset.name}</span>
              </div>
              <div className="watch-price">
                <strong>{formatPrice(quotes[asset.symbol]?.price)}</strong>
                <span
                  className={
                    (quotes[asset.symbol]?.change ?? 0) >= 0
                      ? "market-positive"
                      : "market-negative"
                  }
                >
                  {formatPercent(quotes[asset.symbol]?.changePercent)}
                </span>
              </div>
            </Link>
          ))}
        </div>
      ) : watchlistSummary ? (
        <p>No assets in your watchlist yet.</p>
      ) : (
        <div className="watchlist-card-empty">
          <p>You don't have a watchlist yet.</p>
          <Button size="sm" render={<Link to="/watchlist" />}>
            Create watchlist
          </Button>
        </div>
      )}
    </section>
  );
};

import { useAuth0 } from "@auth0/auth0-react";
import { ChevronRight, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "../../components/ui/button";
import { AssetLogo } from "../../components/markets/asset-logo";
import { MarketMovers } from "../../components/markets/market-movers";
import { NewsList } from "../../components/markets/news-list";
import NotAuthenticated from "../no-auth/not-authenticated";
import {
  getApiErrorMessage,
  useGetAssetsQuery,
  useGetMarketClockQuery,
  type BrokerAsset,
} from "../../redux/api/broker-api";
import { useGetStockSnapshotsQuery } from "../../redux/api/market-data-api";
import {
  INDEX_PROXIES,
  formatCompact,
  formatPercent,
  formatPrice,
  getSnapshotQuote,
  searchAssets,
} from "./market-data";
import "./markets.css";
import "../../components/markets/market-widgets.css";

const PAGE_SIZE = 25;

/** Shown before the user searches, in this order, when the broker lists them. */
const FEATURED_SYMBOLS = [
  "AAPL", "MSFT", "NVDA", "AMZN", "GOOGL", "META", "TSLA", "BRK.B", "JPM", "V",
  "UNH", "XOM", "JNJ", "WMT", "MA", "PG", "AVGO", "HD", "COST", "NFLX",
  "AMD", "KO", "PEP", "DIS", "INTC",
];

const phaseLabels: Record<string, string> = {
  closed: "Market closed",
  pre: "Pre-market",
  core: "Market open",
  lunch: "Market break",
  post: "After hours",
};

export default function Markets() {
  const { isLoading, isAuthenticated, error: authError } = useAuth0();
  const {
    data: assets = [],
    isLoading: isLoadingAssets,
    error: assetsError,
  } = useGetAssetsQuery();
  const { data: marketClock, error: clockError } = useGetMarketClockQuery();
  const [search, setSearch] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const clock = marketClock?.clocks[0];
  const phaseLabel = clock ? phaseLabels[clock.phase] ?? "Market status" : undefined;
  const phaseUntil = clock?.phase_until
    ? new Date(clock.phase_until).toLocaleTimeString(undefined, {
        hour: "numeric",
        minute: "2-digit",
      })
    : undefined;

  const matchingAssets = useMemo<BrokerAsset[]>(() => {
    if (search.trim()) return searchAssets(assets, search, assets.length);
    const bySymbol = new Map(assets.map((asset) => [asset.symbol, asset]));
    return FEATURED_SYMBOLS.flatMap((symbol) => bySymbol.get(symbol) ?? []);
  }, [assets, search]);
  const visibleAssets = matchingAssets.slice(0, visibleCount);
  const visibleSymbols = useMemo(
    () => visibleAssets.map((asset) => asset.symbol),
    [visibleAssets],
  );

  const indexSymbols = useMemo(() => INDEX_PROXIES.map(({ symbol }) => symbol), []);
  const { data: indexSnapshots, error: indexError } =
    useGetStockSnapshotsQuery(indexSymbols, { pollingInterval: 60_000 });
  const {
    data: snapshots,
    isFetching: isFetchingSnapshots,
    error: snapshotsError,
  } = useGetStockSnapshotsQuery(visibleSymbols, {
    skip: visibleSymbols.length === 0,
    pollingInterval: 60_000,
  });

  if (isLoading)
    return <div className="auth-loading">Loading your workspace...</div>;
  if (!isAuthenticated) return <NotAuthenticated />;
  if (authError)
    return <div className="auth-loading error-message">{authError.message}</div>;

  return (
    <main className="markets-page">
      <div className="markets-heading">
        <div>
          <p className="eyebrow">Market intelligence</p>
          <h1>Markets</h1>
          <p className="markets-subheading">
            Live prices, movers and news for U.S. equities.
          </p>
        </div>
        <div className="markets-open">
          <span />
          {clock
            ? phaseLabel
            : clockError
              ? "Market status unavailable"
              : "Loading market status"}
          {clockError ? (
            <small role="alert">{getApiErrorMessage(clockError)}</small>
          ) : (
            phaseUntil && <small>Next phase at {phaseUntil}</small>
          )}
        </div>
      </div>

      <section className="index-grid" aria-label="Market indices">
        {INDEX_PROXIES.map(({ symbol, label }) => {
          const quote = getSnapshotQuote(indexSnapshots?.[symbol]);
          const positive = (quote.change ?? 0) >= 0;
          return (
            <Link className="index-card" key={symbol} to={`/markets/${symbol}`}>
              <span>{label}</span>
              <strong>{formatPrice(quote.price)}</strong>
              {indexError ? (
                <small className="market-negative">Unavailable</small>
              ) : (
                <small className={positive ? "market-positive" : "market-negative"}>
                  {formatPercent(quote.changePercent)} · {symbol}
                </small>
              )}
            </Link>
          );
        })}
      </section>

      <MarketMovers />

      <div className="markets-toolbar">
        <div className="section-title">
          <p className="eyebrow">Explore assets</p>
          <h2>{search.trim() ? "Search results" : "Popular stocks"}</h2>
        </div>
        <label className="market-search">
          <Search />
          <input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setVisibleCount(PAGE_SIZE);
            }}
            placeholder="Search stocks or symbols"
            aria-label="Search stocks or symbols"
          />
        </label>
      </div>
      {snapshotsError && (
        <p className="market-list-status error-message" role="alert">
          Couldn't load prices: {getApiErrorMessage(snapshotsError)}
        </p>
      )}
      <section className="asset-table" aria-label="Assets">
        <div className="asset-table-header">
          <span>Asset</span>
          <span>Last price</span>
          <span>Today</span>
          <span>Volume</span>
          <span>Exchange</span>
        </div>
        {isLoadingAssets ? (
          <p role="status" className="auth-loading">Loading assets...</p>
        ) : assetsError ? (
          <p role="alert" className="auth-loading error-message">
            {getApiErrorMessage(assetsError)}
          </p>
        ) : visibleAssets.length ? (
          visibleAssets.map((asset) => {
            const quote = getSnapshotQuote(snapshots?.[asset.symbol]);
            const pending = !snapshots && isFetchingSnapshots;
            return (
              <Link
                className="asset-row"
                to={`/markets/${asset.symbol}`}
                key={asset.symbol}
              >
                <span className="asset-identity">
                  <AssetLogo symbol={asset.symbol} />
                  <span>
                    <strong>{asset.symbol}</strong>
                    <small>{asset.name}</small>
                  </span>
                </span>
                <span>{pending ? "…" : formatPrice(quote.price)}</span>
                <span
                  className={
                    quote.change === undefined
                      ? undefined
                      : quote.change >= 0
                        ? "market-positive"
                        : "market-negative"
                  }
                >
                  {pending ? "…" : formatPercent(quote.changePercent)}
                </span>
                <span>{pending ? "…" : formatCompact(quote.volume)}</span>
                <span className="asset-sector">{asset.exchange}</span>
                <ChevronRight />
              </Link>
            );
          })
        ) : (
          <p className="auth-loading">
            {search ? "No assets match your search." : "No assets are available."}
          </p>
        )}
      </section>
      {matchingAssets.length > visibleCount && (
        <div className="markets-more">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
          >
            Show more ({(matchingAssets.length - visibleCount).toLocaleString()} remaining)
          </Button>
        </div>
      )}

      <section className="market-list market-news" aria-label="Market news">
        <p className="eyebrow">Market pulse</p>
        <h3>Latest news</h3>
        <NewsList limit={8} />
      </section>
    </main>
  );
}

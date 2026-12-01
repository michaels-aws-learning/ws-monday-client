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
  type BrokerAsset,
} from "../../redux/api/broker-api";
import { useMarketStatus } from "../../redux/api/use-market-status";
import { useGetStockSnapshotsQuery } from "../../redux/api/market-data-api";
import {
  INDEX_PROXIES,
  formatCompact,
  formatPercent,
  formatPrice,
  getSnapshotQuote,
} from "./market-data";
import {
  ASSET_SEARCH_MAX_LIMIT,
  toSearchQuery,
  useSearchAssetsQuery,
} from "../../redux/api/market-search-api";
import { useDebouncedValue } from "../../hooks/use-debounced-value";
import "./markets.css";
import "../../components/markets/market-widgets.css";

const PAGE_SIZE = 25;

/** Shown before the user searches, in this order, when the broker lists them. */
const FEATURED_SYMBOLS = [
  "AAPL", "MSFT", "NVDA", "AMZN", "GOOGL", "META", "TSLA", "BRK.B", "JPM", "V",
  "UNH", "XOM", "JNJ", "WMT", "MA", "PG", "AVGO", "HD", "COST", "NFLX",
  "AMD", "KO", "PEP", "DIS", "INTC",
];

export default function Markets() {
  const { isLoading, isAuthenticated, error: authError } = useAuth0();
  const {
    data: assets = [],
    isLoading: isLoadingAssets,
    error: assetsError,
  } = useGetAssetsQuery();
  const marketStatus = useMarketStatus();
  const [search, setSearch] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Typed searches go to the Market Search API; the featured list uses the broker asset list.
  const searchText = useDebouncedValue(toSearchQuery(search), 250);
  const assetSearch = useSearchAssetsQuery(
    { q: searchText, limit: ASSET_SEARCH_MAX_LIMIT, assetClass: "us_equity", status: "active" },
    { skip: !searchText },
  );
  const isSearching = Boolean(toSearchQuery(search));
  const searchResults = searchText ? assetSearch.currentData : undefined;

  const matchingAssets = useMemo<BrokerAsset[]>(() => {
    if (isSearching) return searchResults ?? [];
    const bySymbol = new Map(assets.map((asset) => [asset.symbol, asset]));
    return FEATURED_SYMBOLS.flatMap((symbol) => bySymbol.get(symbol) ?? []);
  }, [assets, isSearching, searchResults]);
  const listLoading = isSearching
    ? searchText !== toSearchQuery(search) || (assetSearch.isFetching && !searchResults)
    : isLoadingAssets;
  const listError = isSearching ? assetSearch.error : assetsError;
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
        <div className="markets-open" data-phase={marketStatus.phase}>
          <span />
          {marketStatus.label}
          {marketStatus.error ? (
            <small role="alert">{getApiErrorMessage(marketStatus.error)}</small>
          ) : (
            marketStatus.detail && <small>{marketStatus.detail}</small>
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
        {listLoading ? (
          <p role="status" className="auth-loading">
            {isSearching ? "Searching..." : "Loading assets..."}
          </p>
        ) : listError ? (
          <p role="alert" className="auth-loading error-message">
            {getApiErrorMessage(listError)}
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
        <h3>
          Business headlines{" "}
          <Link to="/news" className="screener-link">All news</Link>
        </h3>
        <NewsList topic="business" limit={8} />
      </section>
    </main>
  );
}

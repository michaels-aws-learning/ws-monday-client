import { ArrowRight, Search, SlidersHorizontal } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AssetLogo } from "../../components/markets/asset-logo";
import { NewsList } from "../../components/markets/news-list";
import { StockTable } from "../../components/markets/stock-table";
import { Button } from "../../components/ui/button";
import { getApiErrorMessage } from "../../redux/api/broker-api";
import { useGetStockSnapshotsBatchedQuery } from "../../redux/api/market-data-api";
import {
  ASSET_SEARCH_EXCHANGES,
  ASSET_SEARCH_MAX_LIMIT,
  toSearchQuery,
  useSearchAssetsQuery,
} from "../../redux/api/market-search-api";
import { formatCompact, formatPercent, formatPrice, formatSignedPrice } from "../markets/market-data";
import { buildRows, sortRows, type SortDirection, type SortKey } from "../screener/stock-rows";
import { addRecentSearch, GLOBAL_RECENT_SEARCHES } from "../../lib/recent-searches";
import "../screener/screener.css";
import "../../components/markets/market-widgets.css";
import "./search-results.css";

const PAGE_SIZE = 25;
const SUGGESTIONS = ["AAPL", "NVDA", "MSFT", "TSLA", "SPY", "QQQ", "AMZN", "META"];
const sortKeys: SortKey[] = ["rank", "symbol", "price", "change", "changePercent", "volume"];

export default function SearchResults() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const query = toSearchQuery(searchParams.get("q") ?? "");
  const exchange = searchParams.get("ex") ?? "";
  const tradableOnly = searchParams.get("tradable") === "1";
  const sortParam = searchParams.get("sort") as SortKey | null;
  const sort: SortKey = sortParam && sortKeys.includes(sortParam) ? sortParam : "rank";
  const dirParam = searchParams.get("dir");
  const direction: SortDirection =
    dirParam === "asc" || dirParam === "desc" ? dirParam : sort === "rank" || sort === "symbol" ? "asc" : "desc";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);

  const [input, setInput] = useState(query);
  const [inputSource, setInputSource] = useState(query);
  if (inputSource !== query) {
    // Query changed from outside (top-bar search, back/forward): sync the box.
    setInputSource(query);
    setInput(query);
  }

  const setParams = (changes: Record<string, string | undefined>, resetPage = true) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
    if (resetPage) next.delete("page");
    setSearchParams(next);
  };

  // The Market Search API ranks results (symbol prefix, then name) and applies the filters.
  const {
    currentData,
    isFetching: isLoadingAssets,
    error: assetsError,
  } = useSearchAssetsQuery(
    {
      q: query,
      limit: ASSET_SEARCH_MAX_LIMIT,
      assetClass: "us_equity",
      status: "active",
      exchange: exchange || undefined,
      tradable: tradableOnly || undefined,
    },
    { skip: !query },
  );
  const matches = useMemo(() => currentData ?? [], [currentData]);
  const assetsBySymbol = useMemo(() => new Map(matches.map((asset) => [asset.symbol, asset])), [matches]);
  const quotedSymbols = useMemo(() => matches.map((asset) => asset.symbol), [matches]);
  const snapshotsQuery = useGetStockSnapshotsBatchedQuery(quotedSymbols, {
    skip: quotedSymbols.length === 0,
    pollingInterval: 60_000,
  });

  const rows = useMemo(
    () =>
      sortRows(
        buildRows(matches.map((asset) => asset.symbol), assetsBySymbol, snapshotsQuery.data),
        sort,
        direction,
      ),
    [matches, assetsBySymbol, snapshotsQuery.data, sort, direction],
  );

  const exact = matches.find((asset) => asset.symbol.toLowerCase() === query.toLowerCase());
  const topRow = exact ? rows.find((row) => row.symbol === exact.symbol) : undefined;
  const newsSymbols = matches.slice(0, 3).map((asset) => asset.symbol);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next = input.trim();
    if (!next) return;
    addRecentSearch(GLOBAL_RECENT_SEARCHES, { query: next });
    setSearchParams({ q: next });
  };

  const onSort = (key: SortKey) => {
    const nextDirection =
      sort === key ? (direction === "asc" ? "desc" : "asc") : key === "symbol" || key === "rank" ? "asc" : "desc";
    setParams({ sort: key === "rank" ? undefined : key, dir: key === "rank" ? undefined : nextDirection });
  };

  const tone =
    topRow?.change === undefined || topRow.change === 0 ? "" : topRow.change > 0 ? "market-positive" : "market-negative";

  return (
    <div className="page-wrap search-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Search</p>
          <h1>{query ? <>Results for “{query}”</> : "Search stocks"}</h1>
          {query && !isLoadingAssets && (
            <p className="subheading">
              {matches.length >= ASSET_SEARCH_MAX_LIMIT ? `Top ${ASSET_SEARCH_MAX_LIMIT}` : matches.length.toLocaleString()}{" "}
              {matches.length === 1 ? "match" : "matches"} by symbol or company name
            </p>
          )}
        </div>
        <Link to="/screener" className="screener-link">
          <SlidersHorizontal /> Open screener
        </Link>
      </div>

      <form className="search-page-form" onSubmit={submit} role="search">
        <Search aria-hidden="true" />
        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Search by symbol or company name"
          aria-label="Search by symbol or company name"
          autoFocus={!query}
        />
        <Button type="submit" size="sm" className="search-page-submit">Search</Button>
      </form>

      {assetsError && <p className="error-message" role="alert">{getApiErrorMessage(assetsError)}</p>}

      {!query ? (
        <section className="panel search-empty">
          <p>Search across every active U.S. stock and ETF. Try a ticker or company name:</p>
          <div className="screener-presets">
            {SUGGESTIONS.map((symbol) => (
              <button
                key={symbol}
                type="button"
                onClick={() => {
                  addRecentSearch(GLOBAL_RECENT_SEARCHES, { query: symbol });
                  setSearchParams({ q: symbol });
                }}
              >
                {symbol}
              </button>
            ))}
          </div>
        </section>
      ) : (
        <>
          {exact && topRow && (
            <Link to={`/markets/${exact.symbol}`} className="panel search-top-result">
              <AssetLogo symbol={exact.symbol} size="large" />
              <div>
                <p className="eyebrow">Top result · {exact.exchange}</p>
                <h2>{exact.symbol} <span>{exact.name}</span></h2>
              </div>
              <div className="search-top-quote">
                <strong>{formatPrice(topRow.price)}</strong>
                <span className={tone}>
                  {formatSignedPrice(topRow.change)} ({formatPercent(topRow.changePercent)})
                </span>
                <small>
                  Vol {formatCompact(topRow.volume)}
                  {topRow.dayLow !== undefined && ` · ${formatPrice(topRow.dayLow)} – ${formatPrice(topRow.dayHigh)}`}
                </small>
              </div>
              <ArrowRight className="search-top-arrow" />
            </Link>
          )}

          <div className="search-layout">
            <section className="panel" aria-label="Search results">
              <div className="search-filters">
                <select
                  value={exchange}
                  onChange={(event) => setParams({ ex: event.target.value || undefined })}
                  aria-label="Exchange"
                >
                  <option value="">All exchanges</option>
                  {ASSET_SEARCH_EXCHANGES.map((value) => (
                    <option key={value} value={value}>{value}</option>
                  ))}
                </select>
                <label>
                  <input
                    type="checkbox"
                    checked={tradableOnly}
                    onChange={(event) => setParams({ tradable: event.target.checked ? "1" : undefined })}
                  />
                  Tradable only
                </label>
                {snapshotsQuery.isFetching && <span className="screener-muted">Loading quotes…</span>}
              </div>
              {matches.length >= ASSET_SEARCH_MAX_LIMIT && (
                <p className="screener-notice">
                  Showing the {ASSET_SEARCH_MAX_LIMIT} best matches. Refine your search or filter by exchange to narrow it down.
                </p>
              )}
              {snapshotsQuery.error && (
                <p className="error-message" role="alert">Couldn't load quotes: {getApiErrorMessage(snapshotsQuery.error)}</p>
              )}
              {isLoadingAssets ? (
                <p className="screener-muted" role="status">Searching…</p>
              ) : (
                <StockTable
                  rows={rows}
                  sortKey={sort}
                  sortDirection={direction}
                  onSort={onSort}
                  page={page}
                  pageSize={PAGE_SIZE}
                  onPageChange={(next) => setParams({ page: String(next) }, false)}
                  isLoadingQuotes={snapshotsQuery.isLoading}
                  emptyState={
                    <>
                      No stocks match “{query}”{exchange || tradableOnly ? " with these filters" : ""}.{" "}
                      {exchange || tradableOnly ? (
                        <button type="button" className="screener-link" onClick={() => setParams({ ex: undefined, tradable: undefined })}>
                          Clear filters
                        </button>
                      ) : (
                        <button type="button" className="screener-link" onClick={() => navigate("/screener")}>
                          Try the screener
                        </button>
                      )}
                    </>
                  }
                />
              )}
            </section>

            {newsSymbols.length > 0 && (
              <aside className="panel search-news" aria-label="Related news">
                <p className="eyebrow">Related news</p>
                <h2>{newsSymbols.join(", ")}</h2>
                <NewsList symbols={newsSymbols} limit={6} />
              </aside>
            )}
          </div>
        </>
      )}
    </div>
  );
}

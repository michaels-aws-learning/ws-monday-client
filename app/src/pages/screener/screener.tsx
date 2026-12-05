import { History, RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useSearchParams, type SetURLSearchParams } from "react-router-dom";
import { StockTable } from "../../components/markets/stock-table";
import { Button } from "../../components/ui/button";
import { getApiErrorMessage, useGetAssetsQuery } from "../../redux/api/broker-api";
import { ASSET_SEARCH_MAX_LIMIT, useSearchAssetsQuery } from "../../redux/api/market-search-api";
import {
  useGetMostActivesQuery,
  useGetMoversQuery,
  useGetStockSnapshotsBatchedQuery,
} from "../../redux/api/market-data-api";
import {
  ALL_UNIVERSE_LIMIT,
  activeFilterCount,
  attributeOptions,
  hasQuoteFilters,
  matchesAssetFilters,
  matchesQuery,
  matchesQuoteFilters,
  parseFilters,
  presets,
  sortFallback,
  toSearchParams,
  universes,
  type ScreenerFilters,
} from "./screener-model";
import { buildRows, sortRows, type SortKey, type StockRow } from "./stock-rows";
import { SCREENER_RECENT_SEARCHES, useRecentSearches } from "../../lib/recent-searches";
import "./screener.css";

const PAGE_SIZE = 50;
const MOST_ACTIVE_TOP = 100;
const MOVERS_TOP = 50;
const SEARCH_DEBOUNCE_MS = 300;

/** Writes the search to the URL, keeping the default sort in step with it. */
const applyQuery = (setSearchParams: SetURLSearchParams, query: string) =>
  setSearchParams(
    (previous) => {
      const current = parseFilters(previous);
      const sort = previous.has("sort")
        ? { sort: current.sort, direction: current.direction }
        : sortFallback(current.universe, query);
      return toSearchParams({ ...current, ...sort, query, page: 1 });
    },
    { replace: true },
  );

type NumberDraft = Record<"priceMin" | "priceMax" | "changeMin" | "changeMax" | "volumeMin", string>;

const toDraft = (filters: ScreenerFilters): NumberDraft => ({
  priceMin: filters.priceMin?.toString() ?? "",
  priceMax: filters.priceMax?.toString() ?? "",
  changeMin: filters.changeMin?.toString() ?? "",
  changeMax: filters.changeMax?.toString() ?? "",
  volumeMin: filters.volumeMin?.toString() ?? "",
});

const parseDraftNumber = (value: string) => {
  const cleaned = value.replace(/[$,%\s]/g, "");
  if (!cleaned) return undefined;
  const multiplier = /m$/i.test(cleaned) ? 1_000_000 : /k$/i.test(cleaned) ? 1_000 : 1;
  const parsed = Number(cleaned.replace(/[mk]$/i, "")) * multiplier;
  return Number.isFinite(parsed) ? parsed : undefined;
};

export default function Screener() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = useMemo(() => parseFilters(searchParams), [searchParams]);
  const update = (changes: Partial<ScreenerFilters>, resetPage = true) =>
    setSearchParams(toSearchParams({ ...filters, ...changes, ...(resetPage ? { page: 1 } : {}) }), {
      replace: true,
    });

  // Numeric inputs are edited as a draft and applied together.
  const [draft, setDraft] = useState<NumberDraft>(() => toDraft(filters));
  const [queryInput, setQueryInput] = useState(filters.query);
  const [draftSource, setDraftSource] = useState(searchParams.toString());
  if (draftSource !== searchParams.toString()) {
    // URL changed (preset, reset, back/forward): re-seed the inputs.
    setDraftSource(searchParams.toString());
    setDraft(toDraft(filters));
    // Don't fight the user's typing (e.g. a trailing space mid-word).
    if (queryInput.trim() !== filters.query) setQueryInput(filters.query);
  }

  // Apply the search once typing pauses, so quotes aren't refetched per keystroke.
  useEffect(() => {
    const query = queryInput.trim();
    if (query === filters.query) return;
    const timer = window.setTimeout(() => applyQuery(setSearchParams, query), SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [queryInput, filters.query, setSearchParams]);

  const { data: assets = [], isLoading: isLoadingAssets, error: assetsError } = useGetAssetsQuery();

  // Searching "All U.S. stocks" goes to the Market Search API, which ranks the
  // matches; single-value filters are sent along so the 50 results are relevant.
  const searchesAll = filters.universe === "all" && Boolean(filters.query);
  const assetSearch = useSearchAssetsQuery(
    {
      q: filters.query,
      limit: ASSET_SEARCH_MAX_LIMIT,
      assetClass: "us_equity",
      status: "active",
      exchange: filters.exchanges.length === 1 ? filters.exchanges[0] : undefined,
      tradable: filters.attributes.includes("tradable") || undefined,
    },
    { skip: !searchesAll },
  );
  const searchResults = searchesAll ? assetSearch.currentData : undefined;

  const assetsBySymbol = useMemo(() => {
    const map = new Map(assets.map((asset) => [asset.symbol, asset]));
    searchResults?.forEach((asset) => map.set(asset.symbol, asset));
    return map;
  }, [assets, searchResults]);
  const exchangeOptions = useMemo(() => {
    const counts = new Map<string, number>();
    assets.forEach((asset) => counts.set(asset.exchange, (counts.get(asset.exchange) ?? 0) + 1));
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [assets]);

  const { universe } = filters;
  const byVolume = useGetMostActivesQuery(
    { by: "volume", top: MOST_ACTIVE_TOP },
    { skip: universe !== "most_active", pollingInterval: 60_000 },
  );
  const byTrades = useGetMostActivesQuery(
    { by: "trades", top: MOST_ACTIVE_TOP },
    { skip: universe !== "most_traded", pollingInterval: 60_000 },
  );
  const movers = useGetMoversQuery(MOVERS_TOP, {
    skip: universe !== "gainers" && universe !== "losers",
    pollingInterval: 60_000,
  });
  const sourceQuery =
    universe === "most_active" ? byVolume : universe === "most_traded" ? byTrades : universe === "all" ? undefined : movers;

  // Symbols in the chosen universe that pass the asset-only filters.
  const { symbols, extras, truncatedFrom } = useMemo(() => {
    const extrasMap = new Map<string, Partial<StockRow>>();
    let list: string[];
    let truncated: number | undefined;

    if (universe === "most_active" || universe === "most_traded") {
      const actives = (universe === "most_active" ? byVolume.data : byTrades.data)?.most_actives ?? [];
      actives.forEach((active) => extrasMap.set(active.symbol, { tradeCount: active.trade_count }));
      list = actives.map((active) => active.symbol);
    } else if (universe === "gainers" || universe === "losers") {
      const ranked = (universe === "gainers" ? movers.data?.gainers : movers.data?.losers) ?? [];
      ranked.forEach((mover) =>
        extrasMap.set(mover.symbol, { price: mover.price, change: mover.change, changePercent: mover.percent_change }),
      );
      list = ranked.map((mover) => mover.symbol);
    } else {
      // Search results arrive ranked by relevance (exact ticker first); otherwise alphabetical.
      const pool = filters.query
        ? (searchResults ?? [])
        : [...assets].sort((a, b) => a.symbol.localeCompare(b.symbol));
      const matching = pool
        .filter((asset) => matchesAssetFilters(asset, filters))
        .map((asset) => asset.symbol);
      if (matching.length > ALL_UNIVERSE_LIMIT) truncated = matching.length;
      list = matching.slice(0, ALL_UNIVERSE_LIMIT);
    }

    if (universe !== "all")
      list = list.filter((symbol) => {
        const asset = assetsBySymbol.get(symbol);
        return matchesAssetFilters(asset, filters) && matchesQuery(symbol, asset?.name, filters.query);
      });
    return { symbols: list, extras: extrasMap, truncatedFrom: truncated };
  }, [universe, byVolume.data, byTrades.data, movers.data, assets, assetsBySymbol, searchResults, filters]);

  const snapshotsQuery = useGetStockSnapshotsBatchedQuery(symbols, {
    skip: symbols.length === 0,
    pollingInterval: 60_000,
  });

  const rows = useMemo(() => {
    const all = buildRows(symbols, assetsBySymbol, snapshotsQuery.data, extras);
    const filtered = all.filter((row) => matchesQuoteFilters(row, filters));
    return sortRows(filtered, filters.sort, filters.direction);
  }, [symbols, assetsBySymbol, snapshotsQuery.data, extras, filters]);

  const applyNumbers = (event?: FormEvent) => {
    event?.preventDefault();
    update({
      priceMin: parseDraftNumber(draft.priceMin),
      priceMax: parseDraftNumber(draft.priceMax),
      changeMin: parseDraftNumber(draft.changeMin),
      changeMax: parseDraftNumber(draft.changeMax),
      volumeMin: parseDraftNumber(draft.volumeMin),
    });
  };

  const toggle = <T extends string>(list: T[], value: T) =>
    list.includes(value) ? list.filter((item) => item !== value) : [...list, value];

  const onSort = (key: SortKey) => {
    const isNumeric = key !== "symbol" && key !== "rank";
    const direction =
      filters.sort === key ? (filters.direction === "asc" ? "desc" : "asc") : isNumeric ? "desc" : "asc";
    update({ sort: key, direction });
  };

  // Resetting the filter panel keeps the chosen list and the search.
  const resetAll = () =>
    setSearchParams(
      toSearchParams({ ...parseFilters(new URLSearchParams()), universe, query: filters.query, ...sortFallback(universe, filters.query) }),
      { replace: true },
    );
  const clearSearch = () => {
    setQueryInput("");
    applyQuery(setSearchParams, "");
  };
  // A search is remembered once the user commits to it (Enter or leaving the box),
  // not for every pause while typing.
  const recent = useRecentSearches(SCREENER_RECENT_SEARCHES);
  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    const query = queryInput.trim();
    applyQuery(setSearchParams, query);
    if (query) recent.add({ query });
  };
  const runRecentSearch = (query: string) => {
    setQueryInput(query);
    applyQuery(setSearchParams, query);
    recent.add({ query });
  };
  const filterCount = activeFilterCount(filters);
  const isLoadingUniverse =
    isLoadingAssets || Boolean(sourceQuery?.isLoading) || (searchesAll && assetSearch.isFetching && !searchResults);
  const universeError =
    sourceQuery?.error ?? (searchesAll ? assetSearch.error : universe === "all" ? assetsError : undefined);
  const isLoadingQuotes = snapshotsQuery.isLoading && hasQuoteFilters(filters) === false;
  const universeInfo = universes.find((option) => option.value === universe);

  return (
    <div className="page-wrap screener-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Tools</p>
          <h1>Stock screener</h1>
          <p className="subheading">Find U.S. stocks by price, momentum, volume and trading features.</p>
        </div>
      </div>

      <form className="screener-search" role="search" onSubmit={submitSearch}>
        <Search aria-hidden="true" />
        <input
          value={queryInput}
          onChange={(event) => setQueryInput(event.target.value)}
          onBlur={() => {
            const query = queryInput.trim();
            if (query) recent.add({ query });
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape" && queryInput) {
              event.preventDefault();
              clearSearch();
            }
          }}
          placeholder={
            universe === "all"
              ? "Search all U.S. stocks by ticker or company name"
              : `Search ${universeInfo?.label.toLowerCase() ?? "stocks"} by ticker or company name`
          }
          aria-label="Search stocks by ticker or company name"
          autoComplete="off"
          spellCheck={false}
        />
        {queryInput && (
          <button type="button" className="screener-search-clear" aria-label="Clear search" onClick={clearSearch}>
            <X />
          </button>
        )}
      </form>

      {!queryInput.trim() && recent.items.length > 0 && (
        <div className="screener-recent" aria-label="Recent searches">
          <span className="screener-recent-label">
            <History aria-hidden="true" /> Recent
          </span>
          {recent.items.map((item) => (
            <span key={item.query} className="screener-recent-chip">
              <button type="button" onClick={() => runRecentSearch(item.query)}>
                {item.query}
              </button>
              <button
                type="button"
                className="screener-recent-remove"
                aria-label={`Remove “${item.query}” from recent searches`}
                onClick={() => recent.remove(item)}
              >
                <X />
              </button>
            </span>
          ))}
          <button type="button" className="screener-link" onClick={recent.clear}>
            Clear
          </button>
        </div>
      )}

      <div className="screener-universes" role="tablist" aria-label="Stock universe">
        {universes.map((option) => (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={option.value === universe}
            className={option.value === universe ? "active" : ""}
            onClick={() => update({ universe: option.value, ...sortFallback(option.value, filters.query) })}
          >
            {option.label}
          </button>
        ))}
      </div>
      <p className="screener-universe-note">{universeInfo?.description}</p>

      <div className="screener-layout">
        <aside className="panel screener-filters" aria-label="Filters">
          <div className="screener-filters-heading">
            <h2><SlidersHorizontal /> Filters {filterCount > 0 && <span>{filterCount}</span>}</h2>
            {filterCount > 0 && (
              <button type="button" className="screener-link" onClick={resetAll}>
                <RotateCcw /> Reset
              </button>
            )}
          </div>

          <div className="screener-presets">
            {presets.map((preset) => (
              <button key={preset.label} type="button" onClick={() => update(preset.apply)}>
                {preset.label}
              </button>
            ))}
          </div>

          <form className="screener-number-filters" onSubmit={applyNumbers}>
            <fieldset>
              <legend>Price ($)</legend>
              <input
                value={draft.priceMin}
                onChange={(event) => setDraft({ ...draft, priceMin: event.target.value })}
                placeholder="Min"
                inputMode="decimal"
                aria-label="Minimum price"
              />
              <span>to</span>
              <input
                value={draft.priceMax}
                onChange={(event) => setDraft({ ...draft, priceMax: event.target.value })}
                placeholder="Max"
                inputMode="decimal"
                aria-label="Maximum price"
              />
            </fieldset>
            <fieldset>
              <legend>Change today (%)</legend>
              <input
                value={draft.changeMin}
                onChange={(event) => setDraft({ ...draft, changeMin: event.target.value })}
                placeholder="Min"
                inputMode="decimal"
                aria-label="Minimum percent change"
              />
              <span>to</span>
              <input
                value={draft.changeMax}
                onChange={(event) => setDraft({ ...draft, changeMax: event.target.value })}
                placeholder="Max"
                inputMode="decimal"
                aria-label="Maximum percent change"
              />
            </fieldset>
            <fieldset>
              <legend>Volume today</legend>
              <input
                value={draft.volumeMin}
                onChange={(event) => setDraft({ ...draft, volumeMin: event.target.value })}
                placeholder="Min, e.g. 1M"
                aria-label="Minimum volume"
                className="wide"
              />
            </fieldset>
            <Button type="submit" size="sm" variant="outline">Apply</Button>
          </form>

          <fieldset className="screener-checks">
            <legend>Exchange</legend>
            {exchangeOptions.map(([exchange, count]) => (
              <label key={exchange}>
                <input
                  type="checkbox"
                  checked={filters.exchanges.includes(exchange)}
                  onChange={() => update({ exchanges: toggle(filters.exchanges, exchange) })}
                />
                {exchange}
                <small>{count.toLocaleString()}</small>
              </label>
            ))}
          </fieldset>

          <fieldset className="screener-checks">
            <legend>Trading features</legend>
            {attributeOptions.map((option) => (
              <label key={option.value}>
                <input
                  type="checkbox"
                  checked={filters.attributes.includes(option.value)}
                  onChange={() => update({ attributes: toggle(filters.attributes, option.value) })}
                />
                {option.label}
              </label>
            ))}
          </fieldset>
        </aside>

        <section className="panel screener-results" aria-label="Results">
          <div className="screener-results-heading">
            <h2>
              {isLoadingUniverse ? "Loading…" : `${rows.length.toLocaleString()} ${rows.length === 1 ? "stock" : "stocks"}`}
            </h2>
            {snapshotsQuery.isFetching && !snapshotsQuery.isLoading && <span className="screener-muted">Updating quotes…</span>}
            {snapshotsQuery.fulfilledTimeStamp && (
              <span className="screener-muted">
                Quotes as of {new Date(snapshotsQuery.fulfilledTimeStamp).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
              </span>
            )}
          </div>

          {truncatedFrom && (
            <p className="screener-notice">
              {truncatedFrom.toLocaleString()} stocks match. Quotes are loaded for the first{" "}
              {ALL_UNIVERSE_LIMIT.toLocaleString()} alphabetically. Add an exchange or trading-feature filter to narrow the list.
            </p>
          )}
          {universeError ? (
            <p className="error-message" role="alert">{getApiErrorMessage(universeError)}</p>
          ) : snapshotsQuery.error ? (
            <p className="error-message" role="alert">Couldn't load quotes: {getApiErrorMessage(snapshotsQuery.error)}</p>
          ) : null}

          {isLoadingUniverse || (snapshotsQuery.isLoading && hasQuoteFilters(filters)) ? (
            <p className="screener-muted" role="status">Loading stocks…</p>
          ) : (
            <StockTable
              rows={rows}
              sortKey={filters.sort}
              sortDirection={filters.direction}
              onSort={onSort}
              page={filters.page}
              pageSize={PAGE_SIZE}
              onPageChange={(page) => update({ page }, false)}
              isLoadingQuotes={isLoadingQuotes}
              showTrades={universe === "most_active" || universe === "most_traded"}
              emptyState={
                <>
                  {filters.query ? (
                    <>No stocks in {universeInfo?.label ?? "this list"} match “{filters.query}”{filterCount > 0 ? " with these filters" : ""}.</>
                  ) : (
                    <>No stocks match these filters.</>
                  )}{" "}
                  {filters.query && universe !== "all" && (
                    <button
                      type="button"
                      className="screener-link"
                      onClick={() => update({ universe: "all", ...sortFallback("all", filters.query) })}
                    >
                      Search all U.S. stocks
                    </button>
                  )}{" "}
                  {filterCount > 0 && (
                    <button type="button" className="screener-link" onClick={resetAll}>Clear filters</button>
                  )}
                </>
              }
            />
          )}
        </section>
      </div>
    </div>
  );
}

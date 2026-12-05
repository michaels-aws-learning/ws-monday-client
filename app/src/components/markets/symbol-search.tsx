import { History, Search, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { useNavigate } from "react-router-dom";
import type { BrokerAsset } from "../../redux/api/broker-api";
import { toSearchQuery, useSearchAssetsQuery } from "../../redux/api/market-search-api";
import { useDebouncedValue } from "../../hooks/use-debounced-value";
import { useRecentSearches, type RecentSearch } from "../../lib/recent-searches";
import { cn } from "../../lib/utils";

const SUGGESTION_LIMIT = 8;
const TYPE_DEBOUNCE_MS = 200;
import "./market-widgets.css";

type SymbolSearchProps = {
  placeholder?: string;
  className?: string;
  /** Focus the input with Ctrl/⌘+K. */
  enableShortcut?: boolean;
  /** Called instead of navigating to the asset page. */
  onSelect?: (asset: BrokerAsset) => void;
  showShortcutHint?: boolean;
  /**
   * Remember searches under this localStorage key and list them when the box
   * is focused and empty. Navigation mode only (ignored with `onSelect`).
   */
  recentKey?: string;
};

export const SymbolSearch = ({
  placeholder = "Search markets, stocks, ETFs...",
  className,
  enableShortcut = false,
  onSelect,
  showShortcutHint = false,
  recentKey,
}: SymbolSearchProps) => {
  const navigate = useNavigate();
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const searchText = useDebouncedValue(toSearchQuery(query), TYPE_DEBOUNCE_MS);
  const isTyping = searchText !== toSearchQuery(query);
  const {
    currentData,
    isFetching,
    isError,
  } = useSearchAssetsQuery(
    { q: searchText, limit: SUGGESTION_LIMIT, assetClass: "us_equity", status: "active" },
    { skip: !searchText },
  );
  const results = currentData ?? [];
  const isLoading = isTyping || (isFetching && !currentData);

  const recentsEnabled = Boolean(recentKey) && !onSelect;
  const recent = useRecentSearches(recentKey ?? "");
  const recents = recentsEnabled ? recent.items : [];

  useEffect(() => {
    if (!enableShortcut) return;
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [enableShortcut]);

  const close = () => {
    setQuery("");
    setOpen(false);
    inputRef.current?.blur();
  };

  const select = (asset: BrokerAsset) => {
    const typed = query.trim();
    close();
    if (onSelect) {
      onSelect(asset);
      return;
    }
    if (recentsEnabled)
      recent.add({ query: typed || asset.symbol, symbol: asset.symbol, name: asset.name, exchange: asset.exchange });
    navigate(`/markets/${asset.symbol}`);
  };

  const openResultsPage = (q = query.trim()) => {
    close();
    if (recentsEnabled) recent.add({ query: q });
    navigate(`/search?q=${encodeURIComponent(q)}`);
  };

  const openRecent = (item: RecentSearch) => {
    if (item.symbol) {
      close();
      recent.add(item); // Move it to the top.
      navigate(`/markets/${item.symbol}`);
    } else {
      openResultsPage(item.query);
    }
  };

  const showList = open && query.trim().length > 0;
  const showRecents = open && !showList && recents.length > 0;

  // In navigation mode the list ends with a "See all results" option.
  const showSeeAll = !onSelect && query.trim().length > 0;
  const seeAllIndex = results.length;
  const lastIndex = showRecents ? recents.length - 1 : showSeeAll ? seeAllIndex : results.length - 1;

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((index) => Math.min(index + 1, lastIndex));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => Math.max(index - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (showRecents) {
        // Only open a recent search the user has arrowed to.
        const item = recents[activeIndex];
        if (item) openRecent(item);
        return;
      }
      if (showSeeAll && (activeIndex === seeAllIndex || results.length === 0)) {
        openResultsPage();
        return;
      }
      const asset = results[activeIndex] ?? results[0];
      if (asset) select(asset);
    } else if (event.key === "Escape") {
      setOpen(false);
      inputRef.current?.blur();
    }
  };

  return (
    <div className={cn("symbol-search", className)}>
      <Search aria-hidden="true" />
      <input
        ref={inputRef}
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setActiveIndex(event.target.value.trim() ? 0 : -1);
          setOpen(true);
        }}
        onFocus={() => {
          setOpen(true);
          if (!query.trim()) setActiveIndex(-1);
        }}
        onBlur={() => setOpen(false)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        aria-label={placeholder}
        role="combobox"
        aria-expanded={showList || showRecents}
        aria-controls={listId}
        aria-autocomplete="list"
        autoComplete="off"
      />
      {showShortcutHint && <kbd>Ctrl K</kbd>}
      {showRecents && (
        <ul className="symbol-search-results" id={listId} role="listbox" aria-label="Recent searches">
          <li className="symbol-search-recent-heading" role="presentation">
            <span>Recent searches</span>
            <button
              type="button"
              onMouseDown={(event) => {
                event.preventDefault();
                recent.clear();
              }}
            >
              Clear
            </button>
          </li>
          {recents.map((item, index) => (
            <li
              key={item.symbol ?? `q:${item.query}`}
              role="option"
              aria-selected={index === activeIndex}
              className={cn("symbol-search-recent", !item.symbol && "is-query", index === activeIndex && "active")}
              onMouseDown={(event) => {
                event.preventDefault();
                openRecent(item);
              }}
              onMouseEnter={() => setActiveIndex(index)}
            >
              {item.symbol ? (
                <>
                  <strong>{item.symbol}</strong>
                  <span>{item.name ?? item.query}</span>
                </>
              ) : (
                <>
                  <History aria-hidden="true" />
                  <span className="symbol-search-recent-query">{item.query}</span>
                </>
              )}
              <button
                type="button"
                className="symbol-search-recent-remove"
                aria-label={`Remove ${item.symbol ?? item.query} from recent searches`}
                onMouseDown={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  recent.remove(item);
                  setActiveIndex(-1);
                }}
              >
                <X />
              </button>
            </li>
          ))}
        </ul>
      )}
      {showList && (
        <ul className="symbol-search-results" id={listId} role="listbox">
          {isLoading ? (
            <li className="symbol-search-empty">Searching...</li>
          ) : isError ? (
            <li className="symbol-search-empty">Asset search is unavailable.</li>
          ) : results.length === 0 ? (
            <li className="symbol-search-empty">No matching assets.</li>
          ) : (
            results.map((asset, index) => (
              <li
                key={asset.id}
                role="option"
                aria-selected={index === activeIndex}
                className={index === activeIndex ? "active" : undefined}
                // Select on mousedown so the input's blur doesn't close the list first.
                onMouseDown={(event) => {
                  event.preventDefault();
                  select(asset);
                }}
                onMouseEnter={() => setActiveIndex(index)}
              >
                <strong>{asset.symbol}</strong>
                <span>{asset.name}</span>
                <small>{asset.exchange}</small>
              </li>
            ))
          )}
          {showSeeAll && !isLoading && !isError && (
            <li
              role="option"
              aria-selected={activeIndex === seeAllIndex}
              className={`symbol-search-see-all${activeIndex === seeAllIndex ? " active" : ""}`}
              onMouseDown={(event) => {
                event.preventDefault();
                openResultsPage();
              }}
              onMouseEnter={() => setActiveIndex(seeAllIndex)}
            >
              <Search aria-hidden="true" />
              <span>See all results for “{query.trim()}”</span>
            </li>
          )}
        </ul>
      )}
    </div>
  );
};

import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { useMemo } from "react";
import { getApiErrorMessage, useGetMarketClockQuery } from "../../redux/api/broker-api";
import { useGetStockSnapshotsQuery } from "../../redux/api/market-data-api";
import {
  INDEX_PROXIES,
  formatPercent,
  formatPrice,
  getSnapshotQuote,
} from "../../pages/markets/market-data";

const phaseLabels: Record<string, string> = {
  closed: "Market closed",
  pre: "Pre-market",
  core: "Market open",
  lunch: "Market break",
  post: "After hours",
};

/** Extra liquid names shown after the index proxies. */
const TICKER_SYMBOLS = ["AAPL", "MSFT", "NVDA", "AMZN", "GOOGL", "META", "TSLA"];

export const MarketTicker = () => {
  const { data, error, isLoading } = useGetMarketClockQuery();
  const symbols = useMemo(
    () => [...INDEX_PROXIES.map(({ symbol }) => symbol), ...TICKER_SYMBOLS],
    [],
  );
  const { data: snapshots } = useGetStockSnapshotsQuery(symbols, {
    pollingInterval: 60_000,
  });

  const clock = data?.clocks[0];
  const status = clock
    ? phaseLabels[clock.phase] ?? "Market status unavailable"
    : isLoading
      ? "Loading market status"
      : "Market status unavailable";
  const nextTransition =
    clock?.phase_until &&
    new Date(clock.phase_until).toLocaleTimeString(undefined, {
      hour: "numeric",
      minute: "2-digit",
    });

  const quoteItems = symbols.flatMap((symbol) => {
    const quote = getSnapshotQuote(snapshots?.[symbol]);
    if (quote.price === undefined) return [];
    const label = INDEX_PROXIES.find((proxy) => proxy.symbol === symbol)?.label ?? symbol;
    const positive = (quote.change ?? 0) >= 0;
    return [
      { key: symbol, label, price: formatPrice(quote.price), change: formatPercent(quote.changePercent), positive },
    ];
  });

  const items = (
    <>
      <div className="ticker-item">
        <span className="ticker-symbol">MARKET STATUS</span>
        <strong>{status}</strong>
        <span className={error ? "ticker-negative" : "ticker-positive"}>
          {error
            ? getApiErrorMessage(error)
            : nextTransition
              ? `Next phase ${nextTransition}`
              : ""}
        </span>
      </div>
      {quoteItems.map((item) => (
        <div className="ticker-item" key={item.key}>
          <span className="ticker-symbol">{item.label}</span>
          <strong>{item.price}</strong>
          <span className={item.positive ? "ticker-positive" : "ticker-negative"}>
            {item.positive ? <ArrowUpRight /> : <ArrowDownRight />}
            {item.change}
          </span>
        </div>
      ))}
    </>
  );

  return (
    <aside className="market-ticker" aria-label="Market status and prices">
      {/* The track scrolls by 50%, so its content is rendered twice for a seamless loop. */}
      <div className="ticker-track">
        {items}
        {quoteItems.length > 0 && <div aria-hidden="true" style={{ display: "contents" }}>{items}</div>}
      </div>
    </aside>
  );
};

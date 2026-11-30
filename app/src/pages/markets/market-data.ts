import type { BrokerAsset } from "../../redux/api/broker-api";
import type { StockBar, StockSnapshot } from "../../redux/api/market-data-api";

export type ChartCandle = {
  /** Unix timestamp in seconds (lightweight-charts UTCTimestamp). */
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};

export type MarketAsset = {
  symbol: string;
  name: string;
  exchange: string;
  /** Formatted last price, e.g. "$182.31", or "Unavailable". */
  price: string;
  priceValue?: number;
  change: string;
  changePercent: string;
  positive: boolean;
  sector: string;
  marketCap: string;
  volume: string;
  peRatio: string;
  dividendYield: string;
  dayRange: string;
  previousClose: string;
  description: string;
  chart: ChartCandle[];
};

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const compact = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 2,
});

export const formatPrice = (value?: number) =>
  value === undefined || Number.isNaN(value) ? "—" : usd.format(value);

export const formatCompact = (value?: number) =>
  value === undefined || Number.isNaN(value) ? "—" : compact.format(value);

export const formatSignedPrice = (value?: number) =>
  value === undefined || Number.isNaN(value)
    ? "—"
    : `${value >= 0 ? "+" : "−"}${usd.format(Math.abs(value))}`;

export const formatPercent = (value?: number) =>
  value === undefined || Number.isNaN(value)
    ? "—"
    : `${value >= 0 ? "+" : "−"}${Math.abs(value).toFixed(2)}%`;

export type SnapshotQuote = {
  price?: number;
  previousClose?: number;
  change?: number;
  changePercent?: number;
  volume?: number;
  dayHigh?: number;
  dayLow?: number;
};

/** Latest price and change versus the previous session close. */
export const getSnapshotQuote = (snapshot?: StockSnapshot): SnapshotQuote => {
  if (!snapshot) return {};
  const price =
    snapshot.latestTrade?.p ?? snapshot.dailyBar?.c ?? snapshot.minuteBar?.c;
  const previousClose = snapshot.prevDailyBar?.c;
  const change =
    price !== undefined && previousClose !== undefined
      ? price - previousClose
      : undefined;
  const changePercent =
    change !== undefined && previousClose ? (change / previousClose) * 100 : undefined;

  return {
    price,
    previousClose,
    change,
    changePercent,
    volume: snapshot.dailyBar?.v,
    dayHigh: snapshot.dailyBar?.h,
    dayLow: snapshot.dailyBar?.l,
  };
};

export const toChartCandles = (bars: StockBar[] = []): ChartCandle[] =>
  bars.map((bar) => ({
    time: Math.floor(new Date(bar.t).getTime() / 1000),
    open: bar.o,
    high: bar.h,
    low: bar.l,
    close: bar.c,
    volume: bar.v,
  }));

export const toMarketAsset = (
  asset: BrokerAsset,
  snapshot?: StockSnapshot,
  bars?: StockBar[],
): MarketAsset => {
  const quote = getSnapshotQuote(snapshot);
  return {
    symbol: asset.symbol,
    name: asset.name,
    exchange: asset.exchange,
    price: quote.price === undefined ? "Unavailable" : formatPrice(quote.price),
    priceValue: quote.price,
    change: formatSignedPrice(quote.change),
    changePercent: formatPercent(quote.changePercent),
    positive: (quote.change ?? 0) >= 0,
    sector: asset.class,
    marketCap: "—",
    volume: formatCompact(quote.volume),
    peRatio: "—",
    dividendYield: "—",
    dayRange:
      quote.dayLow !== undefined && quote.dayHigh !== undefined
        ? `${formatPrice(quote.dayLow)} – ${formatPrice(quote.dayHigh)}`
        : "—",
    previousClose: formatPrice(quote.previousClose),
    description:
      "Company profile details are not provided by the connected APIs. Price, volume and news data come from the market data API.",
    chart: toChartCandles(bars),
  };
};

// ---- Chart ranges -------------------------------------------------------

export type ChartTimeRange = "1D" | "5D" | "1M" | "3M" | "6M" | "YTD" | "1Y" | "5Y" | "ALL";

export const chartTimeRanges: ChartTimeRange[] = [
  "1D", "5D", "1M", "3M", "6M", "YTD", "1Y", "5Y", "ALL",
];

const DAY_MS = 24 * 60 * 60 * 1000;

/** Bar timeframe and start date to request for a chart range. */
export const getRangeRequest = (
  range: ChartTimeRange,
  now = new Date(),
): { timeframe: string; start: string; intraday: boolean } => {
  const daysAgo = (days: number) =>
    new Date(now.getTime() - days * DAY_MS).toISOString().slice(0, 10);

  switch (range) {
    // Look back far enough to cover weekends/holidays; 1D is trimmed to the
    // most recent session by `trimToRange`.
    case "1D":
      return { timeframe: "5Min", start: daysAgo(5), intraday: true };
    case "5D":
      return { timeframe: "30Min", start: daysAgo(9), intraday: true };
    case "1M":
      return { timeframe: "1Hour", start: daysAgo(31), intraday: true };
    case "3M":
      return { timeframe: "1Day", start: daysAgo(92), intraday: false };
    case "6M":
      return { timeframe: "1Day", start: daysAgo(183), intraday: false };
    case "YTD":
      return { timeframe: "1Day", start: `${now.getUTCFullYear()}-01-01`, intraday: false };
    case "1Y":
      return { timeframe: "1Day", start: daysAgo(366), intraday: false };
    case "5Y":
      return { timeframe: "1Week", start: daysAgo(5 * 366), intraday: false };
    case "ALL":
      return { timeframe: "1Month", start: "2000-01-01", intraday: false };
  }
};

const sessionDate = (bar: StockBar) =>
  new Date(bar.t).toLocaleDateString("en-US", { timeZone: "America/New_York" });

/** Keeps only the bars that belong to the requested range. */
export const trimToRange = (range: ChartTimeRange, bars: StockBar[] = []) => {
  if (bars.length === 0) return bars;
  if (range === "1D") {
    const lastSession = sessionDate(bars[bars.length - 1]);
    return bars.filter((bar) => sessionDate(bar) === lastSession);
  }
  if (range === "5D") {
    const sessions = [...new Set(bars.map(sessionDate))].slice(-5);
    return bars.filter((bar) => sessions.includes(sessionDate(bar)));
  }
  return bars;
};

/** ETFs used as stand-ins for the major indices. */
export const INDEX_PROXIES = [
  { symbol: "SPY", label: "S&P 500" },
  { symbol: "QQQ", label: "NASDAQ 100" },
  { symbol: "DIA", label: "DOW 30" },
  { symbol: "IWM", label: "RUSSELL 2000" },
] as const;

/** Line colors for comparison series on the price chart. */
export const comparisonColors = ["#2b72d6", "#c64f5b", "#c39232", "#45866a"];

// ---- Search & news helpers ----------------------------------------------

/** Ranks exact symbol, then symbol prefix, then name matches. */
export const searchAssets = (assets: BrokerAsset[], rawQuery: string, limit = 8) => {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return [];
  const scored: { asset: BrokerAsset; score: number }[] = [];
  for (const asset of assets) {
    const symbol = asset.symbol.toLowerCase();
    const name = asset.name.toLowerCase();
    let score = -1;
    if (symbol === query) score = 0;
    else if (symbol.startsWith(query)) score = 1;
    else if (name.startsWith(query)) score = 2;
    else if (name.includes(query)) score = 3;
    if (score >= 0) scored.push({ asset, score });
  }
  return scored
    .sort((a, b) => a.score - b.score || a.asset.symbol.length - b.asset.symbol.length)
    .slice(0, limit)
    .map(({ asset }) => asset);
};

const relativeTime = new Intl.RelativeTimeFormat("en-US", { numeric: "auto" });

/** "5 minutes ago", "3 hours ago", "yesterday", ... */
export const formatNewsAge = (isoDate: string, now = Date.now()) => {
  const minutes = Math.round((new Date(isoDate).getTime() - now) / 60000);
  if (Math.abs(minutes) < 60) return relativeTime.format(minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return relativeTime.format(hours, "hour");
  return relativeTime.format(Math.round(hours / 24), "day");
};

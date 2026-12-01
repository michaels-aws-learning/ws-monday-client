import type { BrokerAsset } from "../../redux/api/broker-api";
import type { StockSnapshots } from "../../redux/api/market-data-api";
import { getSnapshotQuote } from "../markets/market-data";

/** One stock row: broker asset metadata joined with its market snapshot. */
export type StockRow = {
  symbol: string;
  name?: string;
  exchange?: string;
  asset?: BrokerAsset;
  price?: number;
  change?: number;
  changePercent?: number;
  volume?: number;
  dayLow?: number;
  dayHigh?: number;
  previousClose?: number;
  /** Trade count from the most-actives screener, when that's the source. */
  tradeCount?: number;
  /** Position in the original ordering (relevance / ranking). */
  rank: number;
};

export const buildRows = (
  symbols: string[],
  assetsBySymbol: Map<string, BrokerAsset>,
  snapshots: StockSnapshots | undefined,
  extras: Map<string, Partial<StockRow>> = new Map(),
): StockRow[] =>
  symbols.map((symbol, rank) => {
    const asset = assetsBySymbol.get(symbol);
    const quote = getSnapshotQuote(snapshots?.[symbol]);
    return {
      symbol,
      name: asset?.name,
      exchange: asset?.exchange,
      asset,
      price: quote.price,
      change: quote.change,
      changePercent: quote.changePercent,
      volume: quote.volume,
      dayLow: quote.dayLow,
      dayHigh: quote.dayHigh,
      previousClose: quote.previousClose,
      rank,
      ...extras.get(symbol),
    };
  });

export type SortKey = "rank" | "symbol" | "price" | "change" | "changePercent" | "volume";
export type SortDirection = "asc" | "desc";

/** Rows missing the sort value always go last, whichever the direction. */
export const sortRows = (rows: StockRow[], key: SortKey, direction: SortDirection) => {
  const factor = direction === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    if (key === "symbol") return factor * a.symbol.localeCompare(b.symbol);
    const av = a[key];
    const bv = b[key];
    if (av === undefined && bv === undefined) return a.rank - b.rank;
    if (av === undefined) return 1;
    if (bv === undefined) return -1;
    return factor * (av - bv) || a.rank - b.rank;
  });
};

export const assetFlags = (asset?: BrokerAsset) =>
  asset
    ? [
        !asset.tradable && "Not tradable",
        asset.fractionable && "Fractional",
        asset.marginable && "Marginable",
        asset.shortable && "Shortable",
      ].filter((flag): flag is string => Boolean(flag))
    : [];

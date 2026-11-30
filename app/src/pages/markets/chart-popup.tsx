import { useAuth0 } from "@auth0/auth0-react";
import { ArrowLeft } from "lucide-react";
import { useMemo } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  getApiErrorMessage,
  useGetAssetQuery,
} from "../../redux/api/broker-api";
import {
  useGetStockBarsQuery,
  useGetStockSnapshotQuery,
} from "../../redux/api/market-data-api";
import {
  chartTimeRanges,
  getRangeRequest,
  toChartCandles,
  toMarketAsset,
  trimToRange,
  type ChartTimeRange,
} from "./market-data";
import {
  ChartTimeRangeControls,
  PriceChart,
  type ChartType,
} from "../../components/markets/price-chart";
import NotAuthenticated from "../no-auth/not-authenticated";
import "./markets.css";
import "./chart-features.css";
import "./chart-type-picker.css";
import "./chart-range.css";
import "./chart-height.css";

const chartTypes: ChartType[] = [
  "candlestick",
  "bar",
  "line",
  "area",
  "baseline",
  "histogram",
];

export default function ChartPopup() {
  const { symbol = "NVDA" } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isLoading, isAuthenticated } = useAuth0();
  const {
    data: brokerAsset,
    isLoading: isLoadingAsset,
    error,
  } = useGetAssetQuery(symbol);
  const requestedType = searchParams.get("type");
  const chartType =
    chartTypes.find((type) => type === requestedType) ?? "candlestick";
  const requestedRange = searchParams.get("range");
  const timeRange: ChartTimeRange =
    chartTimeRanges.find((range) => range === requestedRange) ?? "1M";
  const rangeRequest = useMemo(() => getRangeRequest(timeRange), [timeRange]);
  const { data: snapshot } = useGetStockSnapshotQuery(symbol, {
    pollingInterval: 30_000,
  });
  const {
    data: bars,
    isFetching: isFetchingBars,
    error: barsError,
  } = useGetStockBarsQuery({
    symbols: [symbol],
    timeframe: rangeRequest.timeframe,
    start: rangeRequest.start,
  });
  const candles = useMemo(
    () => toChartCandles(trimToRange(timeRange, bars?.[symbol])),
    [bars, symbol, timeRange],
  );
  const asset = useMemo(
    () =>
      brokerAsset
        ? { ...toMarketAsset(brokerAsset, snapshot), chart: candles }
        : undefined,
    [brokerAsset, snapshot, candles],
  );

  if (isLoading) return <div className="auth-loading">Loading your workspace...</div>;
  if (!isAuthenticated) return <NotAuthenticated />;
  if (isLoadingAsset) return <div className="auth-loading">Loading asset details...</div>;
  if (error)
    return (
      <div className="auth-loading error-message" role="alert">
        {getApiErrorMessage(error)}
      </div>
    );
  if (!asset) return <div className="auth-loading">Asset not found.</div>;

  return (
    <main className="chart-popup-page">
      <header className="chart-popup-header">
        <Link className="back-link" to={`/markets/${asset.symbol}`}>
          <ArrowLeft /> Return to {asset.symbol}
        </Link>
        <div>
          <p className="eyebrow">{asset.exchange} / Price history</p>
          <h1>
            {asset.name} <span>{asset.symbol}</span>
          </h1>
        </div>
        <span className="asset-change-note">
          {asset.price}{" "}
          <span className={asset.positive ? "market-positive" : "market-negative"}>
            {asset.change} ({asset.changePercent})
          </span>
        </span>
      </header>
      <section className="chart-popup-surface">
        {barsError && (
          <p className="chart-hint error-message" role="alert">
            Couldn't load price history: {getApiErrorMessage(barsError)}
          </p>
        )}
        <PriceChart
          asset={asset}
          chartType={chartType}
          intraday={rangeRequest.intraday}
          emptyMessage={
            isFetchingBars
              ? "Loading price history..."
              : "No price history is available for this range."
          }
        />
        <ChartTimeRangeControls
          value={timeRange}
          onChange={(range) =>
            setSearchParams((params) => {
              params.set("range", range);
              return params;
            })
          }
        />
      </section>
    </main>
  );
}

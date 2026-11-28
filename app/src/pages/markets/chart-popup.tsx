import { useAuth0 } from "@auth0/auth0-react";
import { ArrowLeft } from "lucide-react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  getApiErrorMessage,
  useGetAssetQuery,
} from "../../redux/api/broker-api";
import { toMarketAsset } from "./market-data";
import { PriceChart, type ChartType } from "../../components/markets/price-chart";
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
  const [searchParams] = useSearchParams();
  const { isLoading, isAuthenticated } = useAuth0();
  const {
    data: brokerAsset,
    isLoading: isLoadingAsset,
    error,
  } = useGetAssetQuery(symbol);
  const requestedType = searchParams.get("type");
  const chartType =
    chartTypes.find((type) => type === requestedType) ?? "candlestick";

  if (isLoading) return <div className="auth-loading">Loading your workspace...</div>;
  if (!isAuthenticated) return <NotAuthenticated />;
  if (isLoadingAsset) return <div className="auth-loading">Loading asset details...</div>;
  if (error)
    return (
      <div className="auth-loading error-message" role="alert">
        {getApiErrorMessage(error)}
      </div>
    );
  if (!brokerAsset)
    return <div className="auth-loading">Asset not found.</div>;

  const asset = toMarketAsset(brokerAsset);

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
          Price history is not included in the connected API.
        </span>
      </header>
      <section className="chart-popup-surface">
        <PriceChart asset={asset} chartType={chartType} />
      </section>
    </main>
  );
}

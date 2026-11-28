import { useAuth0 } from "@auth0/auth0-react";
import {
  ChevronDown,
  Maximize2,
  Minimize2,
  PencilRuler,
  Plus,
  Search,
  ShieldCheck,
  Star,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button } from "../../components/ui/button";
import {
  PriceChart,
  comparisonColors,
} from "../../components/markets/price-chart";
import {
  BuySellModal,
  type TradeOrder,
  type TradeOrderType,
  type TradeSide,
} from "../../components/trading/buy-sell-modal";
import { PreviousNav } from "../../components/previous/previous-nav";
import NotAuthenticated from "../no-auth/not-authenticated";
import {
  getApiErrorMessage,
  useCreateOrderMutation,
  useAddWatchlistAssetMutation,
  useCreateWatchlistMutation,
  useGetAssetQuery,
  useGetAssetsQuery,
  useGetWatchlistQuery,
  useGetWatchlistsQuery,
} from "../../redux/api/broker-api";
import { useBrokerAccount } from "../../redux/api/use-broker-account";
import { toMarketAsset, type MarketAsset } from "./market-data";
import "./markets.css";
import "./chart-features.css";
import "./chart-type-picker.css";
import "./chart-range.css";
import "./chart-height.css";
import "../../components/previous/previous-nav.css";

export default function AssetDetail() {
  const { symbol = "NVDA" } = useParams();
  const { isLoading, isAuthenticated } = useAuth0();
  const {
    data: brokerAsset,
    isLoading: isLoadingAsset,
    error: assetError,
  } = useGetAssetQuery(symbol);
  const { data: brokerAssets = [] } = useGetAssetsQuery();
  const {
    accountId,
    isLoading: isLoadingAccount,
    error: accountError,
  } = useBrokerAccount();
  const {
    data: watchlists = [],
    isLoading: isLoadingWatchlists,
    error: watchlistsError,
  } = useGetWatchlistsQuery(accountId ?? "", { skip: !accountId });
  const firstWatchlist = watchlists[0];
  const {
    data: watchlist,
    isLoading: isLoadingWatchlist,
    error: watchlistDetailError,
  } = useGetWatchlistQuery(
    {
      accountId: accountId ?? "",
      watchlistId: firstWatchlist?.id ?? "",
    },
    { skip: !accountId || !firstWatchlist },
  );
  const [createWatchlist, { isLoading: isCreatingWatchlist }] =
    useCreateWatchlistMutation();
  const [addWatchlistAsset, { isLoading: isAddingWatchlistAsset }] =
    useAddWatchlistAssetMutation();
  const [createOrder, { isLoading: isSubmittingOrder }] =
    useCreateOrderMutation();
  const navigate = useNavigate();
  const chartPanelRef = useRef<HTMLElement>(null);
  const [search, setSearch] = useState("");
  const [drawingMode, setDrawingMode] = useState(false);
  const [clearDrawingSignal, setClearDrawingSignal] = useState(0);
  const [tradeSide, setTradeSide] = useState<TradeSide | null>(null);
  const [quantity, setQuantity] = useState("1");
  const [orderType, setOrderType] = useState<TradeOrderType>("market");
  const [limitPrice, setLimitPrice] = useState("");
  const [orderSheetOpen, setOrderSheetOpen] = useState(false);
  const [tradeNotice, setTradeNotice] = useState("");
  const [tradeError, setTradeError] = useState("");
  const [watchlistNotice, setWatchlistNotice] = useState("");
  const [watchlistError, setWatchlistError] = useState("");
  const [isChartFullscreen, setIsChartFullscreen] = useState(false);
  const [fullscreenError, setFullscreenError] = useState("");
  const [comparisonAssets, setComparisonAssets] = useState<MarketAsset[]>([]);
  const asset = brokerAsset ? toMarketAsset(brokerAsset) : undefined;
  const isWatched = watchlist?.assets.some(
    (watchlistAsset) => watchlistAsset.symbol === symbol,
  ) ?? false;

  useEffect(() => {
    const syncFullscreenState = () => {
      setIsChartFullscreen(document.fullscreenElement === chartPanelRef.current);
    };

    document.addEventListener("fullscreenchange", syncFullscreenState);
    return () =>
      document.removeEventListener("fullscreenchange", syncFullscreenState);
  }, []);

  if (isLoading)
    return <div className="auth-loading">Loading your workspace...</div>;
  if (!isAuthenticated) return <NotAuthenticated />;
  if (isLoadingAsset)
    return <div className="auth-loading">Loading asset details...</div>;
  if (assetError)
    return (
      <div className="auth-loading error-message" role="alert">
        {getApiErrorMessage(assetError)}
      </div>
    );
  if (!asset) return <div className="auth-loading">Asset not found.</div>;

  const handleAssetSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextAsset = brokerAssets.find(
      (item) => item.symbol === search.trim().toUpperCase(),
    );
    if (nextAsset) {
      navigate(`/markets/${nextAsset.symbol}`);
      setSearch("");
    }
  };

  const toggleChartFullscreen = async () => {
    const chartPanel = chartPanelRef.current;
    if (!chartPanel) return;

    try {
      if (document.fullscreenElement === chartPanel) {
        await document.exitFullscreen();
      } else {
        await chartPanel.requestFullscreen();
      }
      setFullscreenError("");
    } catch {
      setFullscreenError("Fullscreen is unavailable in this browser.");
    }
  };

  const openTradeTicket = (side: TradeSide) => {
    setTradeSide(side);
    setQuantity("1");
    setOrderType("market");
    setLimitPrice("");
    setTradeNotice("");
    setTradeError("");
    setOrderSheetOpen(true);
  };

  const handleTradeConfirmation = async (order: TradeOrder) => {
    setTradeSide(null);
    if (!accountId) {
      setTradeError("A brokerage account is required before placing an order.");
      return;
    }

    try {
      const result = await createOrder({
        accountId,
        order: {
          symbol: order.symbol,
          qty: String(order.quantity),
          side: order.side,
          type: order.orderType,
          time_in_force: "day",
          ...(order.orderType === "limit"
            ? { limit_price: String(order.pricePerShare) }
            : {}),
        },
      }).unwrap();
      setTradeNotice(
        `Order submitted for ${order.quantity} ${order.symbol}. Order ID: ${result.id}.`,
      );
    } catch (error) {
      setTradeError(getApiErrorMessage(error));
    }
  };

  const handleAddToWatchlist = async () => {
    if (!accountId || !asset) return;
    setWatchlistNotice("");
    setWatchlistError("");

    try {
      if (firstWatchlist) {
        await addWatchlistAsset({
          accountId,
          watchlistId: firstWatchlist.id,
          symbol: asset.symbol,
        }).unwrap();
      } else {
        await createWatchlist({
          accountId,
          watchlist: { name: "My watchlist", symbols: [asset.symbol] },
        }).unwrap();
      }
      setWatchlistNotice(`${asset.symbol} added to your watchlist.`);
    } catch (error) {
      setWatchlistError(getApiErrorMessage(error));
    }
  };

  const activeComparisonAssets = comparisonAssets.filter(
    (comparisonAsset) => comparisonAsset.symbol !== asset.symbol,
  );

  const addComparisonAsset = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedAsset = brokerAssets.find(
      (item) => item.symbol === event.target.value,
    );
    event.target.value = "";
    if (!selectedAsset || selectedAsset.symbol === asset.symbol) return;
    const comparisonAsset = toMarketAsset(selectedAsset);

    setComparisonAssets((current) =>
      current.some((item) => item.symbol === comparisonAsset.symbol)
        ? current
        : [...current, comparisonAsset],
    );
  };

  return (
    <main className="markets-page asset-detail-page">
      <PreviousNav fallback="/markets" label="Back to markets" />
      <div className="asset-detail-heading">
        <div className="asset-detail-title">
          <span className="asset-logo large">{asset.symbol.slice(0, 1)}</span>
          <div>
            <p className="eyebrow">
              {asset.exchange} / {asset.sector}
            </p>
            <h1>
              {asset.name} <span>{asset.symbol}</span>
            </h1>
          </div>
        </div>
        <div className="asset-actions">
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="Add to watchlist"
            title={isWatched ? "Already in your watchlist" : "Add to watchlist"}
            disabled={
              !accountId ||
              isWatched ||
              isLoadingWatchlists ||
              isLoadingWatchlist ||
              isCreatingWatchlist ||
              isAddingWatchlistAsset ||
              Boolean(watchlistsError || watchlistDetailError)
            }
            onClick={() => void handleAddToWatchlist()}
          >
            <Star />
          </Button>
          <Button
            onClick={() => openTradeTicket("buy")}
            disabled={!accountId || isLoadingAccount || isSubmittingOrder}
          >
            <Plus /> Trade {asset.symbol}
          </Button>
        </div>
      </div>
      <section className="asset-overview">
        <div>
          <span className="asset-price-label">{asset.symbol} price</span>
          <strong className="asset-price">{asset.price}</strong>
          <span className="asset-change-note">
            Live quotes are not included in the connected API.
          </span>
        </div>
        <div className="chart-range">
          <span>Price history unavailable</span>
        </div>
      </section>
      <section className="detail-chart-panel" ref={chartPanelRef}>
        <div className="chart-toolbar">
          <form className="chart-asset-search" onSubmit={handleAssetSearch}>
            <Search />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search another asset"
              aria-label="Search another asset"
            />
          </form>
          <div className="chart-tools">
            <label className="chart-compare-select">
              <span className="sr-only">Compare with another asset</span>
              <select value="" onChange={addComparisonAsset} disabled>
                <option value="">Compare asset</option>
                {brokerAssets.map((comparisonAsset) => (
                  <option
                    key={comparisonAsset.symbol}
                    value={comparisonAsset.symbol}
                    disabled={
                      comparisonAsset.symbol === asset.symbol ||
                      activeComparisonAssets.some(
                        (item) => item.symbol === comparisonAsset.symbol,
                      )
                    }
                  >
                    {comparisonAsset.symbol} · {comparisonAsset.name}
                  </option>
                ))}
              </select>
            </label>
            <Button
              className="trade-buy"
              size="xs"
              onClick={() => openTradeTicket("buy")}
              disabled={!accountId || isLoadingAccount || isSubmittingOrder}
            >
              <Plus /> Buy
            </Button>
            <Button
              className="trade-sell"
              size="xs"
              onClick={() => openTradeTicket("sell")}
              disabled={!accountId || isLoadingAccount || isSubmittingOrder}
            >
              Sell
            </Button>
            <Button
              className={drawingMode ? "chart-tool active" : "chart-tool"}
              variant="ghost"
              size="xs"
              onClick={() => setDrawingMode((active) => !active)}
              disabled
            >
              <PencilRuler /> {drawingMode ? "Drawing" : "Draw level"}
            </Button>
            <Button
              className="chart-tool"
              variant="ghost"
              size="xs"
              onClick={() => setClearDrawingSignal((signal) => signal + 1)}
              disabled
            >
              Clear levels
            </Button>
            <Button
              className="chart-tool"
              variant="ghost"
              size="xs"
              onClick={() => void toggleChartFullscreen()}
              aria-label={isChartFullscreen ? "Exit chart fullscreen" : "View chart fullscreen"}
              aria-pressed={isChartFullscreen}
              title={isChartFullscreen ? "Exit fullscreen" : "Fullscreen"}
            >
              {isChartFullscreen ? <Minimize2 /> : <Maximize2 />}
              {isChartFullscreen ? "Exit fullscreen" : "Fullscreen"}
            </Button>
          </div>
        </div>
        {fullscreenError && (
          <p className="chart-hint" role="status">
            {fullscreenError}
          </p>
        )}
        {activeComparisonAssets.length > 0 && (
          <div className="chart-comparison-legend" aria-label="Compared assets">
            {activeComparisonAssets.map((comparisonAsset) => {
              const colorIndex = comparisonAssets.findIndex(
                (item) => item.symbol === comparisonAsset.symbol,
              );
              const color = comparisonColors[colorIndex % comparisonColors.length];

              return (
                <span className="chart-comparison-item" key={comparisonAsset.symbol}>
                  <span
                    className="chart-comparison-swatch"
                    style={{ backgroundColor: color }}
                    aria-hidden="true"
                  />
                  {comparisonAsset.symbol}
                  <button
                    type="button"
                    aria-label={`Remove ${comparisonAsset.symbol} comparison`}
                    onClick={() =>
                      setComparisonAssets((current) =>
                        current.filter((item) => item.symbol !== comparisonAsset.symbol),
                      )
                    }
                  >
                    <X />
                  </button>
                </span>
              );
            })}
          </div>
        )}
        {drawingMode && (
          <p className="chart-hint">
            Click the chart to place a horizontal price level.
          </p>
        )}
        <PriceChart
          asset={asset}
          comparisonAssets={comparisonAssets}
          drawingMode={drawingMode}
          clearDrawingSignal={clearDrawingSignal}
        />
      </section>
      {accountError && (
        <p className="trade-status error-message" role="alert">
          {getApiErrorMessage(accountError)}
        </p>
      )}
      {(watchlistsError || watchlistDetailError) && (
        <p className="trade-status error-message" role="alert">
          {getApiErrorMessage(watchlistsError ?? watchlistDetailError)}
        </p>
      )}
      {!isLoadingAccount && !accountId && (
        <p className="trade-status" role="status">
          No brokerage account is available for this user.
        </p>
      )}
      {tradeNotice && <p className="trade-status" role="status">{tradeNotice}</p>}
      {tradeError && <p className="trade-status error-message" role="alert">{tradeError}</p>}
      {watchlistNotice && <p className="trade-status" role="status">{watchlistNotice}</p>}
      {watchlistError && <p className="trade-status error-message" role="alert">{watchlistError}</p>}
      {tradeSide && (
        <BuySellModal
          open={orderSheetOpen}
          onOpenChange={(open) => {
            setOrderSheetOpen(open);
            if (!open) setTradeSide(null);
          }}
          asset={asset}
          side={tradeSide}
          quantity={quantity}
          onQuantityChange={setQuantity}
          orderType={orderType}
          onOrderTypeChange={setOrderType}
          limitPrice={limitPrice}
          onLimitPriceChange={setLimitPrice}
          onConfirm={handleTradeConfirmation}
        />
      )}
      <div className="asset-detail-grid">
        <section className="detail-panel">
          <div className="section-title">
            <p className="eyebrow">Company overview</p>
            <h2>About {asset.symbol}</h2>
          </div>
          <p className="asset-description">{asset.description}</p>
          <div className="company-meta">
            <span>
              <small>Exchange</small>
              <strong>{asset.exchange}</strong>
            </span>
            <span>
              <small>Sector</small>
              <strong>{asset.sector}</strong>
            </span>
            <span>
              <small>Dividend yield</small>
              <strong>{asset.dividendYield}</strong>
            </span>
          </div>
        </section>
        <section className="detail-panel">
          <div className="section-title">
            <p className="eyebrow">Key statistics</p>
            <h2>Financial snapshot</h2>
          </div>
          <div className="stats-grid">
            <span>
              <small>Market cap</small>
              <strong>{asset.marketCap}</strong>
            </span>
            <span>
              <small>P/E ratio</small>
              <strong>{asset.peRatio}</strong>
            </span>
            <span>
              <small>Volume</small>
              <strong>{asset.volume}</strong>
            </span>
            <span>
              <small>Day range</small>
              <strong>Unavailable</strong>
            </span>
          </div>
        </section>
      </div>
      <section className="detail-panel financial-panel">
        <div className="section-title">
          <p className="eyebrow">Fundamentals</p>
          <h2>Latest financials</h2>
          <Button variant="ghost" size="xs" disabled>
            Quarterly <ChevronDown />
          </Button>
        </div>
        <div className="financial-grid">
          <p>Financial statements are not included in the connected broker API.</p>
        </div>
        <div className="secure-note">
          <ShieldCheck /> Data shown is for research and informational purposes.
        </div>
      </section>
    </main>
  );
}

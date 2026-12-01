import { useAuth0 } from "@auth0/auth0-react";
import {
  Maximize2,
  Minimize2,
  PencilRuler,
  Plus,
  ShieldCheck,
  Star,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { Button } from "../../components/ui/button";
import {
  ChartTimeRangeControls,
  PriceChart,
} from "../../components/markets/price-chart";
import { AssetLogo } from "../../components/markets/asset-logo";
import { NewsList } from "../../components/markets/news-list";
import { SymbolSearch } from "../../components/markets/symbol-search";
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
import { toast } from "../../lib/toast";
import {
  useGetStockBarsQuery,
  useGetStockSnapshotQuery,
} from "../../redux/api/market-data-api";
import {
  comparisonColors,
  formatPrice,
  getRangeRequest,
  toChartCandles,
  toMarketAsset,
  trimToRange,
  type ChartTimeRange,
  type MarketAsset,
} from "./market-data";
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
  const chartPanelRef = useRef<HTMLElement>(null);
  const [timeRange, setTimeRange] = useState<ChartTimeRange>("1M");
  const [comparisonSymbols, setComparisonSymbols] = useState<string[]>([]);
  const [drawingMode, setDrawingMode] = useState(false);
  const [clearDrawingSignal, setClearDrawingSignal] = useState(0);
  const [tradeSide, setTradeSide] = useState<TradeSide | null>(null);
  const [quantity, setQuantity] = useState("1");
  const [orderType, setOrderType] = useState<TradeOrderType>("market");
  const [limitPrice, setLimitPrice] = useState("");
  const [orderSheetOpen, setOrderSheetOpen] = useState(false);
  const [watchlistNotice, setWatchlistNotice] = useState("");
  const [watchlistError, setWatchlistError] = useState("");
  const [isChartFullscreen, setIsChartFullscreen] = useState(false);
  const [fullscreenError, setFullscreenError] = useState("");
  const {
    data: snapshot,
    error: snapshotError,
  } = useGetStockSnapshotQuery(symbol, { pollingInterval: 30_000 });
  const rangeRequest = useMemo(() => getRangeRequest(timeRange), [timeRange]);
  const activeComparisonSymbols = useMemo(
    () => comparisonSymbols.filter((item) => item !== symbol),
    [comparisonSymbols, symbol],
  );
  const {
    data: bars,
    isFetching: isFetchingBars,
    error: barsError,
  } = useGetStockBarsQuery({
    symbols: [symbol, ...activeComparisonSymbols],
    timeframe: rangeRequest.timeframe,
    start: rangeRequest.start,
  });
  // Candles are memoized apart from the quote so a snapshot refresh doesn't
  // rebuild the chart (and wipe drawn levels / zoom).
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
  const comparisonAssets = useMemo<MarketAsset[]>(
    () =>
      activeComparisonSymbols.flatMap((comparisonSymbol) => {
        const comparisonBroker = brokerAssets.find((item) => item.symbol === comparisonSymbol);
        return comparisonBroker
          ? [toMarketAsset(comparisonBroker, undefined, trimToRange(timeRange, bars?.[comparisonSymbol]))]
          : [];
      }),
    [activeComparisonSymbols, brokerAssets, bars, timeRange],
  );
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
    setOrderSheetOpen(true);
  };

  const handleTradeConfirmation = async (order: TradeOrder) => {
    setTradeSide(null);
    const sideLabel = order.side === "buy" ? "Buy" : "Sell";
    if (!accountId) {
      toast.error({
        title: `${sideLabel} order not placed`,
        description: "A brokerage account is required before placing an order.",
      });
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
      const shares = `${order.quantity} ${order.quantity === 1 ? "share" : "shares"}`;
      toast.success({
        title: `${sideLabel} order submitted`,
        description: `${shares} of ${order.symbol} · ${
          order.orderType === "limit" ? `Limit ${formatPrice(order.pricePerShare)}` : "Market"
        } · Order ID ${result.id}`,
      });
    } catch (error) {
      toast.error({
        title: `${sideLabel} order failed`,
        description: `${order.quantity} ${order.symbol}: ${getApiErrorMessage(error)}`,
      });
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

  const activeComparisonAssets = comparisonAssets;
  const hasChartData = asset.chart.length > 0;
  const quoteTime = snapshot?.latestTrade?.t
    ? new Date(snapshot.latestTrade.t).toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })
    : undefined;

  const addComparisonSymbol = (comparisonSymbol: string) => {
    if (!comparisonSymbol || comparisonSymbol === asset.symbol) return;
    setComparisonSymbols((current) =>
      current.includes(comparisonSymbol) || current.length >= comparisonColors.length
        ? current
        : [...current, comparisonSymbol],
    );
  };

  return (
    <main className="markets-page asset-detail-page">
      <PreviousNav fallback="/markets" label="Back to markets" />
      <div className="asset-detail-heading">
        <div className="asset-detail-title">
          <AssetLogo symbol={asset.symbol} size="large" />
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
          {snapshotError ? (
            <span className="asset-change-note error-message" role="alert">
              Couldn't load the latest quote: {getApiErrorMessage(snapshotError)}
            </span>
          ) : (
            <span className="asset-change-note">
              <span className={asset.positive ? "market-positive" : "market-negative"}>
                {asset.change} ({asset.changePercent})
              </span>{" "}
              today{quoteTime && ` · last trade ${quoteTime}`}
            </span>
          )}
        </div>
        <ChartTimeRangeControls value={timeRange} onChange={setTimeRange} />
      </section>
      <section className="detail-chart-panel" ref={chartPanelRef}>
        <div className="chart-toolbar">
          <SymbolSearch
            className="chart-asset-search"
            placeholder="Search another asset"
          />
          <div className="chart-tools">
            <SymbolSearch
              className="chart-compare-select"
              placeholder={
                activeComparisonSymbols.length >= comparisonColors.length
                  ? "Comparison limit reached"
                  : "Compare asset"
              }
              onSelect={(selected) => addComparisonSymbol(selected.symbol)}
            />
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
              disabled={!hasChartData}
            >
              <PencilRuler /> {drawingMode ? "Drawing" : "Draw level"}
            </Button>
            <Button
              className="chart-tool"
              variant="ghost"
              size="xs"
              onClick={() => setClearDrawingSignal((signal) => signal + 1)}
              disabled={!hasChartData}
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
              const colorIndex = activeComparisonAssets.findIndex(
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
                      setComparisonSymbols((current) =>
                        current.filter((item) => item !== comparisonAsset.symbol),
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
        {barsError && (
          <p className="chart-hint error-message" role="alert">
            Couldn't load price history: {getApiErrorMessage(barsError)}
          </p>
        )}
        <PriceChart
          asset={asset}
          comparisonAssets={comparisonAssets}
          intraday={rangeRequest.intraday}
          emptyMessage={
            isFetchingBars
              ? "Loading price history..."
              : "No price history is available for this range."
          }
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
              <small>Tradable</small>
              <strong>{brokerAsset?.tradable ? "Yes" : "No"}</strong>
            </span>
          </div>
        </section>
        <section className="detail-panel">
          <div className="section-title">
            <p className="eyebrow">Key statistics</p>
            <h2>Today&apos;s session</h2>
          </div>
          <div className="stats-grid">
            <span>
              <small>Open</small>
              <strong>{formatPrice(snapshot?.dailyBar?.o)}</strong>
            </span>
            <span>
              <small>Previous close</small>
              <strong>{asset.previousClose}</strong>
            </span>
            <span>
              <small>Volume</small>
              <strong>{asset.volume}</strong>
            </span>
            <span>
              <small>Day range</small>
              <strong>{asset.dayRange}</strong>
            </span>
            <span>
              <small>VWAP</small>
              <strong>{formatPrice(snapshot?.dailyBar?.vw)}</strong>
            </span>
            <span>
              <small>Bid / Ask</small>
              <strong>
                {snapshot?.latestQuote
                  ? `${formatPrice(snapshot.latestQuote.bp)} / ${formatPrice(snapshot.latestQuote.ap)}`
                  : "—"}
              </strong>
            </span>
          </div>
        </section>
      </div>
      <section className="detail-panel financial-panel">
        <div className="section-title">
          <p className="eyebrow">In the news</p>
          <h2>Latest {asset.symbol} news</h2>
        </div>
        <NewsList symbols={[asset.symbol]} limit={6} />
        <div className="secure-note">
          <ShieldCheck /> Data shown is for research and informational purposes.
        </div>
      </section>
    </main>
  );
}

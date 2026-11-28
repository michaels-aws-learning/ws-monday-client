import { useAuth0 } from "@auth0/auth0-react";
import {
  ChevronRight,
  Search,
  TrendingUp,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "../../components/ui/button";
import NotAuthenticated from "../no-auth/not-authenticated";
import {
  getApiErrorMessage,
  useGetAssetsQuery,
  useGetMarketClockQuery,
} from "../../redux/api/broker-api";
import "./markets.css";

export default function Markets() {
  const { isLoading, isAuthenticated, error: authError } = useAuth0();
  const {
    data: assets = [],
    isLoading: isLoadingAssets,
    error: assetsError,
  } = useGetAssetsQuery();
  const { data: marketClock, error: clockError } = useGetMarketClockQuery();
  const clock = marketClock?.clocks[0];
  const phaseLabels: Record<string, string> = {
    closed: "Market closed",
    pre: "Pre-market",
    core: "Market open",
    lunch: "Market break",
    post: "After hours",
  };
  const phaseLabel = clock
    ? phaseLabels[clock.phase] ?? "Market status"
    : undefined;
  const phaseUntil = clock?.phase_until
    ? new Date(clock.phase_until).toLocaleTimeString(undefined, {
        hour: "numeric",
        minute: "2-digit",
      })
    : undefined;
  const [search, setSearch] = useState("");
  const filteredAssets = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return assets;
    return assets.filter((asset) =>
      `${asset.symbol} ${asset.name} ${asset.exchange}`
        .toLowerCase()
        .includes(query),
    );
  }, [assets, search]);

  if (isLoading)
    return <div className="auth-loading">Loading your workspace...</div>;
  if (!isAuthenticated) return <NotAuthenticated />;
  if (authError)
    return <div className="auth-loading error-message">{authError.message}</div>;

  return (
    <main className="markets-page">
      <div className="markets-heading">
        <div>
          <p className="eyebrow">Market intelligence</p>
          <h1>Markets</h1>
          <p className="markets-subheading">
            Browse asset metadata and trading availability from your broker.
          </p>
        </div>
        <div className="markets-open">
          <span />
          {clock
            ? phaseLabel
            : clockError
              ? "Market status unavailable"
              : "Loading market status"}
          {clockError ? (
            <small role="alert">{getApiErrorMessage(clockError)}</small>
          ) : (
            phaseUntil && <small>Next phase at {phaseUntil}</small>
          )}
        </div>
      </div>

      <section className="index-grid" aria-label="Market indices">
        <div className="index-card">
          <span>Broker assets</span>
          <strong>{assets.length.toLocaleString()}</strong>
          <small>Active U.S. equity assets</small>
        </div>
      </section>

      <div className="markets-toolbar">
        <div className="section-title">
          <p className="eyebrow">Explore assets</p>
          <h2>Tradable assets</h2>
        </div>
        <label className="market-search">
          <Search />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search stocks or symbols"
            aria-label="Search stocks or symbols"
          />
        </label>
      </div>
      <section className="asset-table" aria-label="Popular stocks">
        <div className="asset-table-header">
          <span>Asset</span>
          <span>Exchange</span>
          <span>Asset class</span>
          <span>Status</span>
          <span>Trading</span>
          <span>Fractional</span>
        </div>
        {isLoadingAssets ? (
          <p role="status" className="auth-loading">Loading assets...</p>
        ) : assetsError ? (
          <p role="alert" className="auth-loading error-message">
            {getApiErrorMessage(assetsError)}
          </p>
        ) : filteredAssets.length ? (
          filteredAssets.map((asset) => (
            <Link
              className="asset-row"
              to={`/markets/${asset.symbol}`}
              key={asset.symbol}
            >
              <span className="asset-identity">
                <span className="asset-logo">{asset.symbol.slice(0, 1)}</span>
                <span>
                  <strong>{asset.symbol}</strong>
                  <small>{asset.name}</small>
                </span>
              </span>
              <span>{asset.exchange}</span>
              <span className="asset-sector">{asset.class}</span>
              <span>{asset.status}</span>
              <span>{asset.tradable ? "Tradable" : "Not tradable"}</span>
              <span>{asset.fractionable ? "Yes" : "No"} <ChevronRight /></span>
            </Link>
          ))
        ) : (
          <p className="auth-loading">
            {search ? "No assets match your search." : "No assets are available."}
          </p>
        )}
      </section>

      <section className="market-note">
        <div className="note-icon">
          <TrendingUp />
        </div>
        <div>
          <p className="eyebrow">Market pulse</p>
          <strong>Broker asset directory</strong>
          <p>
            Asset metadata is supplied by your broker. Live prices and market
            history are not included in the connected API.
          </p>
        </div>
        <Button variant="outline" size="sm" disabled>
          View themes <ChevronRight />
        </Button>
      </section>
    </main>
  );
}
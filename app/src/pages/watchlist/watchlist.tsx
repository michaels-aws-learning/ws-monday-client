import { useAuth0 } from "@auth0/auth0-react";
import { Plus, Search, Star, X } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import {
  getApiErrorMessage,
  useAddWatchlistAssetMutation,
  useCreateWatchlistMutation,
  useGetAssetsQuery,
  useGetWatchlistQuery,
  useGetWatchlistsQuery,
  useRemoveWatchlistAssetMutation,
} from "../../redux/api/broker-api";
import { useBrokerAccount } from "../../redux/api/use-broker-account";
import { useMarketStatus } from "../../redux/api/use-market-status";
import { useGetStockSnapshotsQuery } from "../../redux/api/market-data-api";
import { AssetLogo } from "../../components/markets/asset-logo";
import {
  formatPercent,
  formatPrice,
  getSnapshotQuote,
} from "../markets/market-data";
import "../markets/markets.css";
import "../../components/markets/market-widgets.css";
import NotAuthenticated from "../no-auth/not-authenticated";
import "./watchlist.css";

const DEFAULT_WATCHLIST_NAME = "My watchlist";

export default function Watchlist() {
  const { isLoading, isAuthenticated, error: authError } = useAuth0();
  const [query, setQuery] = useState("");
  const [selectedSymbol, setSelectedSymbol] = useState("");
  const [mutationError, setMutationError] = useState("");
  const [newWatchlistName, setNewWatchlistName] = useState(
    DEFAULT_WATCHLIST_NAME,
  );
  const {
    accountId,
    isLoading: isLoadingAccount,
    error: accountError,
  } = useBrokerAccount();
  const marketStatus = useMarketStatus();
  const {
    data: watchlists = [],
    isLoading: isLoadingWatchlists,
    error: watchlistsError,
  } = useGetWatchlistsQuery(accountId ?? "", { skip: !accountId });
  const watchlistSummary = watchlists[0];
  const {
    data: watchlist,
    isLoading: isLoadingWatchlist,
    error: watchlistDetailError,
  } = useGetWatchlistQuery(
    {
      accountId: accountId ?? "",
      watchlistId: watchlistSummary?.id ?? "",
    },
    { skip: !accountId || !watchlistSummary },
  );
  const {
    data: assets = [],
    isLoading: isLoadingAssets,
    error: assetsError,
  } = useGetAssetsQuery();
  const [createWatchlist, { isLoading: isCreatingWatchlist }] =
    useCreateWatchlistMutation();
  const [addAsset, { isLoading: isAddingAsset }] =
    useAddWatchlistAssetMutation();
  const [removeAsset, { isLoading: isRemovingAsset }] =
    useRemoveWatchlistAssetMutation();
  const watchedAssets = useMemo(() => watchlist?.assets ?? [], [watchlist]);
  const watchedSymbols = useMemo(
    () => watchedAssets.map((asset) => asset.symbol),
    [watchedAssets],
  );
  const { data: snapshots, error: snapshotsError } = useGetStockSnapshotsQuery(
    watchedSymbols,
    { skip: watchedSymbols.length === 0, pollingInterval: 60_000 },
  );
  const quotes = useMemo(
    () => watchedSymbols.map((symbol) => getSnapshotQuote(snapshots?.[symbol])),
    [watchedSymbols, snapshots],
  );
  const quotedChanges = quotes.flatMap((quote) =>
    quote.changePercent === undefined ? [] : [quote.changePercent],
  );
  const advancers = quotedChanges.filter((change) => change >= 0).length;
  const averageChange = quotedChanges.length
    ? quotedChanges.reduce((total, change) => total + change, 0) / quotedChanges.length
    : undefined;
  const filteredAssets = useMemo(() => {
    const filter = query.trim().toLowerCase();
    return watchedAssets.filter((asset) =>
      `${asset.symbol} ${asset.name} ${asset.exchange}`
        .toLowerCase()
        .includes(filter),
    );
  }, [query, watchedAssets]);
  const availableAssets = assets.filter(
    (asset) => !watchedAssets.some((watched) => watched.symbol === asset.symbol),
  );
  const isMutating =
    isCreatingWatchlist || isAddingAsset || isRemovingAsset;

  if (isLoading) return <div className="auth-loading">Loading your workspace...</div>;
  if (!isAuthenticated) return <NotAuthenticated />;
  if (authError)
    return <div className="auth-loading error-message">{authError.message}</div>;
  if (isLoadingAccount)
    return <div className="auth-loading">Loading brokerage account...</div>;
  if (accountError)
    return (
      <div className="auth-loading error-message" role="alert">
        Couldn't load your brokerage account: {getApiErrorMessage(accountError)}
      </div>
    );
  if (!accountId)
    return (
      <div className="auth-loading">
        No brokerage account is available for this user.
      </div>
    );
  // Only the watchlists list gates the page. The detail and asset catalog
  // requests report their errors inline so the create flow is always reachable.
  if (isLoadingWatchlists)
    return <div className="auth-loading">Loading watchlist...</div>;
  if (watchlistsError)
    return (
      <div className="auth-loading error-message" role="alert">
        Couldn't load your watchlists: {getApiErrorMessage(watchlistsError)}
      </div>
    );

  const handleAddAsset = async () => {
    setMutationError("");
    if (!selectedSymbol) {
      setMutationError("Select an asset to add.");
      return;
    }

    if (!watchlist) return;

    try {
      await addAsset({
        accountId,
        watchlistId: watchlist.id,
        symbol: selectedSymbol,
      }).unwrap();
      setSelectedSymbol("");
    } catch (error) {
      setMutationError(getApiErrorMessage(error));
    }
  };

  const handleCreateWatchlist = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMutationError("");
    const name = newWatchlistName.trim();
    if (!name) {
      setMutationError("Enter a name for your watchlist.");
      return;
    }

    try {
      await createWatchlist({
        accountId,
        watchlist: { name, symbols: [] },
      }).unwrap();
      setNewWatchlistName(DEFAULT_WATCHLIST_NAME);
    } catch (error) {
      setMutationError(getApiErrorMessage(error));
    }
  };

  if (!watchlistSummary)
    return (
      <main className="watchlist-page">
        <div className="watchlist-heading">
          <div>
            <p className="eyebrow">Keep an eye on</p>
            <h1>Watchlist</h1>
            <p className="watchlist-subheading">
              Track assets in your brokerage watchlist.
            </p>
          </div>
        </div>
        <section className="watchlist-panel-large panel">
          <div className="watchlist-empty">
            <Star />
            <strong>You don't have a watchlist yet</strong>
            <p>Create one to start tracking assets.</p>
            <form
              className="watchlist-create-form"
              onSubmit={(event) => void handleCreateWatchlist(event)}
            >
              <Input
                value={newWatchlistName}
                onChange={(event) => setNewWatchlistName(event.target.value)}
                placeholder="Watchlist name"
                aria-label="Watchlist name"
                maxLength={64}
              />
              <Button
                type="submit"
                disabled={!newWatchlistName.trim() || isCreatingWatchlist}
              >
                <Plus />
                {isCreatingWatchlist ? "Creating..." : "Create watchlist"}
              </Button>
            </form>
            {mutationError && (
              <p className="error-message" role="alert">{mutationError}</p>
            )}
          </div>
        </section>
      </main>
    );

  const handleRemoveAsset = async (symbol: string) => {
    if (!watchlist) return;
    setMutationError("");
    try {
      await removeAsset({
        accountId,
        watchlistId: watchlist.id,
        symbol,
      }).unwrap();
    } catch (error) {
      setMutationError(getApiErrorMessage(error));
    }
  };

  return (
    <main className="watchlist-page">
      <div className="watchlist-heading">
        <div>
          <p className="eyebrow">Keep an eye on</p>
          <h1>Watchlist</h1>
          <p className="watchlist-subheading">
            Track assets in your brokerage watchlist.
          </p>
        </div>
        <div className="watchlist-add-control">
          <select
            value={selectedSymbol}
            onChange={(event) => setSelectedSymbol(event.target.value)}
            aria-label="Asset to add"
            disabled={isLoadingAssets || Boolean(assetsError)}
          >
            <option value="">
              {isLoadingAssets
                ? "Loading assets..."
                : assetsError
                  ? "Assets unavailable"
                  : "Select an asset"}
            </option>
            {availableAssets.map((asset) => (
              <option key={asset.id} value={asset.symbol}>
                {asset.symbol} · {asset.name}
              </option>
            ))}
          </select>
          <Button
            onClick={() => void handleAddAsset()}
            disabled={!selectedSymbol || isMutating}
          >
            <Plus /> Add asset
          </Button>
        </div>
      </div>
      <section className="watchlist-overview">
        <div>
          <span>Watching</span>
          <strong>{watchedAssets.length} assets</strong>
          <small>{watchlist?.name ?? watchlistSummary.name}</small>
        </div>
        <div>
          <span>Market status</span>
          <strong>{marketStatus.label}</strong>
          <small>
            {[
              marketStatus.detail,
              `${watchedAssets.filter((asset) => asset.tradable).length} of ${watchedAssets.length} tradable`,
            ]
              .filter(Boolean)
              .join(" · ")}
          </small>
        </div>
        <div>
          <span>Price movement</span>
          {snapshotsError ? (
            <>
              <strong>Unavailable</strong>
              <small className="error-message">{getApiErrorMessage(snapshotsError)}</small>
            </>
          ) : averageChange === undefined ? (
            <>
              <strong>—</strong>
              <small>Add assets to see today&apos;s movement</small>
            </>
          ) : (
            <>
              <strong className={averageChange >= 0 ? "market-positive" : "market-negative"}>
                {formatPercent(averageChange)} avg
              </strong>
              <small>
                {advancers} up · {quotedChanges.length - advancers} down today
              </small>
            </>
          )}
        </div>
      </section>
      <section className="watchlist-panel-large panel">
        <div className="watchlist-toolbar">
          <div>
            <p className="eyebrow">Your assets</p>
            <h2>Watched securities</h2>
          </div>
          <label className="watchlist-search">
            <Search />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search watchlist"
              aria-label="Search watchlist"
            />
          </label>
        </div>
        {mutationError && (
          <p className="error-message" role="alert">{mutationError}</p>
        )}
        {/* An empty watchlist already shows its own empty state; don't add an
            asset-catalog error on top of it. */}
        {assetsError && watchedAssets.length > 0 && (
          <p className="error-message" role="alert">
            Couldn't load the asset list: {getApiErrorMessage(assetsError)}
          </p>
        )}
        {isLoadingWatchlist ? (
          <p role="status">Loading watchlist assets...</p>
        ) : watchlistDetailError ? (
          <p className="error-message" role="alert">
            Couldn't load "{watchlistSummary.name}":{" "}
            {getApiErrorMessage(watchlistDetailError)}
          </p>
        ) : filteredAssets.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Asset</TableHead>
                <TableHead>Last price</TableHead>
                <TableHead>Today</TableHead>
                <TableHead>Exchange</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredAssets.map((asset) => {
                const quote = getSnapshotQuote(snapshots?.[asset.symbol]);
                return (
                <TableRow key={asset.id}>
                  <TableCell>
                    <Link className="watchlist-asset" to={`/markets/${asset.symbol}`}>
                      <AssetLogo symbol={asset.symbol} className="watchlist-logo" />
                      <span>
                        <strong>{asset.symbol}</strong>
                        <small>{asset.name}</small>
                      </span>
                    </Link>
                  </TableCell>
                  <TableCell>{formatPrice(quote.price)}</TableCell>
                  <TableCell
                    className={
                      quote.change === undefined
                        ? undefined
                        : quote.change >= 0
                          ? "market-positive"
                          : "market-negative"
                    }
                  >
                    {formatPercent(quote.changePercent)}
                  </TableCell>
                  <TableCell>{asset.exchange}</TableCell>
                  <TableCell>{asset.tradable ? "Tradable" : "Not tradable"}</TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      aria-label={`Remove ${asset.symbol} from watchlist`}
                      onClick={() => void handleRemoveAsset(asset.symbol)}
                      disabled={isMutating}
                    >
                      <X />
                    </Button>
                  </TableCell>
                </TableRow>
                );
              })}
            </TableBody>
          </Table>
        ) : (
          <div className="watchlist-empty">
            <Star />
            <strong>
              {query ? "No matching assets" : "Your watchlist is empty"}
            </strong>
            <p>
              {query
                ? "Try another symbol or company name."
                : "Add assets above to start tracking them."}
            </p>
          </div>
        )}
      </section>
    </main>
  );
}

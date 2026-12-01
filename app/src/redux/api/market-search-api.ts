import { createApi } from "@reduxjs/toolkit/query/react";
import { createAuthenticatedBaseQuery } from "./base-service";
import type { BrokerAsset } from "./broker-api";

// Types mirror market-search-api.openapi.json (Market Search API v1).

/** An asset as the search API returns it: Alpaca field names, every field nullable. */
export interface MarketSearchAsset {
  id: string | null;
  class: string | null;
  exchange: string | null;
  symbol: string | null;
  name: string | null;
  status: string | null;
  tradable: boolean | null;
  marginable: boolean | null;
  shortable: boolean | null;
  /** `easy_to_borrow` or `hard_to_borrow`; null for crypto. */
  borrow_status: string | null;
  fractionable: boolean | null;
  attributes: string[] | null;
}

export type MarketSearchErrorCode =
  | "bad_request"
  | "unauthorized"
  | "invalid_token"
  | "not_found"
  | "method_not_allowed"
  | "internal_error"
  | "service_unavailable"
  | "auth_service_unavailable";

/** RFC 9457 problem details. Branch on `errorCode`; `detail` is safe to show. */
export interface MarketSearchProblem {
  type?: string;
  title?: string;
  status: number;
  detail: string;
  instance?: string;
  errorCode: MarketSearchErrorCode;
  traceId?: string;
  requestId?: string;
}

export type AssetSearchRequest = {
  /** 1-50 characters after trimming. */
  q: string;
  /** 1-50, API default 20. */
  limit?: number;
  /** `us_equity` or `crypto`. */
  assetClass?: string;
  exchange?: string;
  status?: "active" | "inactive";
  tradable?: boolean;
};

/** Limits the API enforces; callers should clamp to these. */
export const ASSET_SEARCH_MAX_QUERY = 50;
export const ASSET_SEARCH_MAX_LIMIT = 50;

/** Exchanges the asset list uses, for filter pickers. */
export const ASSET_SEARCH_EXCHANGES = ["NASDAQ", "NYSE", "ARCA", "AMEX", "BATS", "OTC"] as const;

/** Trim and cap the text the way the API expects it ("" means: don't search). */
export const toSearchQuery = (raw: string) => raw.trim().slice(0, ASSET_SEARCH_MAX_QUERY).trim();

/** Normalizes a search record to the BrokerAsset shape the rest of the app uses. */
const toBrokerAsset = (asset: MarketSearchAsset): BrokerAsset | undefined => {
  if (!asset.symbol) return undefined;
  return {
    id: asset.id ?? asset.symbol,
    class: asset.class ?? "",
    exchange: asset.exchange ?? "",
    symbol: asset.symbol,
    name: asset.name ?? asset.symbol,
    status: asset.status ?? "",
    tradable: asset.tradable ?? false,
    fractionable: asset.fractionable ?? false,
    marginable: asset.marginable ?? false,
    shortable: asset.shortable ?? false,
    easy_to_borrow: asset.borrow_status === "easy_to_borrow",
    attributes: asset.attributes ?? [],
  };
};

/**
 * The search service is mounted at `/search` on the shared API gateway, the
 * same way the broker API uses `/broker` and market data uses `/markets`.
 */
const SEARCH_PREFIX = "/search";

export const marketSearchApi = createApi({
  reducerPath: "marketSearchApi",
  baseQuery: createAuthenticatedBaseQuery({
    baseUrl: import.meta.env.VITE_API_BASE_URL,
    baseUrlEnvName: "VITE_API_BASE_URL",
    audience: import.meta.env.VITE_MARKET_SEARCH_AUDIENCE || import.meta.env.VITE_AUDIENCE,
  }),
  // The asset list only changes nightly, so repeat searches can be served from cache.
  keepUnusedDataFor: 5 * 60,
  endpoints: (builder) => ({
    /**
     * Symbol-prefix matches first (exact symbol always first), then name
     * matches, up to `limit` (max 50).
     */
    searchAssets: builder.query<BrokerAsset[], AssetSearchRequest>({
      query: ({ q, limit, assetClass, exchange, status, tradable }) => ({
        url: `${SEARCH_PREFIX}/api/v1/assets/search`,
        params: {
          q: toSearchQuery(q),
          ...(limit !== undefined
            ? { limit: Math.min(Math.max(Math.floor(limit), 1), ASSET_SEARCH_MAX_LIMIT) }
            : {}),
          ...(assetClass ? { asset_class: assetClass } : {}),
          ...(exchange ? { exchange } : {}),
          ...(status ? { status } : {}),
          ...(tradable !== undefined ? { tradable } : {}),
        },
      }),
      transformResponse: (response: MarketSearchAsset[] | null) =>
        (response ?? []).flatMap((asset) => toBrokerAsset(asset) ?? []),
    }),
  }),
});

export const { useSearchAssetsQuery } = marketSearchApi;

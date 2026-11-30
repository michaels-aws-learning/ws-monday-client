import { createApi } from "@reduxjs/toolkit/query/react";
import baseService from "./base-service";

export interface BrokerAccount {
  id: string;
}

export interface BrokerTradingAccount {
  id: string;
  equity: string;
  cash: string;
}

export interface BrokerAsset {
  id: string;
  class: string;
  exchange: string;
  symbol: string;
  name: string;
  status: string;
  tradable: boolean;
  fractionable: boolean;
  marginable: boolean;
  shortable: boolean;
}

export interface BrokerPosition {
  symbol: string;
  asset_id: string;
  exchange: string;
  asset_class: string;
  avg_entry_price: string;
  qty: string;
  qty_available: string;
  side: string;
  market_value: string;
  cost_basis: string;
  unrealized_pl: string;
  unrealized_plpc: string;
  unrealized_intraday_pl: string;
  unrealized_intraday_plpc: string;
  current_price: string;
  lastday_price: string;
  change_today: string;
}

export interface BrokerOrder {
  id: string;
  symbol: string;
  qty?: string | null;
  side: string;
  type?: string;
  status?: string;
  submitted_at?: string;
}

export interface BrokerWatchlistSummary {
  id: string;
  account_id: string;
  name: string;
}

export interface BrokerWatchlist extends BrokerWatchlistSummary {
  assets: BrokerAsset[];
}

export interface BrokerMarketClock {
  phase: string;
  phase_until: string;
  is_market_day: boolean;
}

export interface BrokerMarketClockResponse {
  clocks: BrokerMarketClock[];
}

export interface BrokerPortfolioHistory {
  timestamp: number[];
  equity: Array<number | null>;
  profit_loss: Array<number | null>;
  profit_loss_pct: Array<number | null>;
  base_value: number | null;
  timeframe: string;
}

export interface CreateBrokerOrder {
  symbol: string;
  qty: string;
  side: "buy" | "sell";
  type: "market" | "limit";
  time_in_force: "day";
  limit_price?: string;
}

export interface CreateBrokerWatchlist {
  name: string;
  symbols: string[];
}

export const brokerApi = createApi({
  reducerPath: "brokerApi",
  baseQuery: baseService,
  tagTypes: [
    "Account",
    "Asset",
    "Position",
    "PortfolioHistory",
    "Order",
    "Watchlist",
  ],
  endpoints: (builder) => ({
    getAccounts: builder.query<BrokerAccount[], void>({
      query: () => "/broker/api/v1/accounts",
      providesTags: ["Account"],
    }),
    getTradingAccount: builder.query<BrokerTradingAccount, string>({
      query: (accountId) =>
        `/broker/api/v1/trading/accounts/${encodeURIComponent(accountId)}/account`,
      providesTags: ["Account"],
    }),
    getAssets: builder.query<BrokerAsset[], void>({
      query: () => ({
        url: "/broker/api/v1/assets",
        params: { status: "active", asset_class: "us_equity" },
      }),
      providesTags: ["Asset"],
    }),
    getAsset: builder.query<BrokerAsset, string>({
      query: (symbol) => `/broker/api/v1/assets/${encodeURIComponent(symbol)}`,
      providesTags: (_result, _error, symbol) => [{ type: "Asset", id: symbol }],
    }),
    getMarketClock: builder.query<BrokerMarketClockResponse, void>({
      query: () => "/broker/api/v2/clock",
    }),
    getPositions: builder.query<BrokerPosition[], string>({
      query: (accountId) =>
        `/broker/api/v1/trading/accounts/${encodeURIComponent(accountId)}/positions`,
      providesTags: ["Position"],
    }),
    getPortfolioHistory: builder.query<
      BrokerPortfolioHistory,
      { accountId: string; period: string }
    >({
      query: ({ accountId, period }) => ({
        url: `/broker/api/v1/trading/accounts/${encodeURIComponent(accountId)}/account/portfolio/history`,
        params: { period },
      }),
      providesTags: (_result, _error, { accountId }) => [
        { type: "PortfolioHistory", id: accountId },
      ],
    }),
    getOrders: builder.query<BrokerOrder[], string>({
      query: (accountId) => ({
        url: `/broker/api/v1/trading/accounts/${encodeURIComponent(accountId)}/orders`,
        params: { status: "all", limit: 100 },
      }),
      providesTags: ["Order"],
    }),
    createOrder: builder.mutation<
      BrokerOrder,
      { accountId: string; order: CreateBrokerOrder }
    >({
      query: ({ accountId, order }) => ({
        url: `/broker/api/v1/trading/accounts/${encodeURIComponent(accountId)}/orders`,
        method: "POST",
        body: order,
      }),
      invalidatesTags: (_result, _error, { accountId }) => [
        "Order",
        "Position",
        "Account",
        { type: "PortfolioHistory", id: accountId },
      ],
    }),
    getWatchlists: builder.query<BrokerWatchlistSummary[], string>({
      query: (accountId) =>
        `/broker/api/v1/trading/accounts/${encodeURIComponent(accountId)}/watchlists`,
      providesTags: ["Watchlist"],
    }),
    getWatchlist: builder.query<
      BrokerWatchlist,
      { accountId: string; watchlistId: string }
    >({
      query: ({ accountId, watchlistId }) =>
        `/broker/api/v1/trading/accounts/${encodeURIComponent(accountId)}/watchlists/${encodeURIComponent(watchlistId)}`,
      providesTags: ["Watchlist"],
    }),
    createWatchlist: builder.mutation<
      BrokerWatchlist,
      { accountId: string; watchlist: CreateBrokerWatchlist }
    >({
      query: ({ accountId, watchlist }) => ({
        url: `/broker/api/v1/trading/accounts/${encodeURIComponent(accountId)}/watchlists`,
        method: "POST",
        body: watchlist,
      }),
      invalidatesTags: ["Watchlist"],
    }),
    addWatchlistAsset: builder.mutation<
      BrokerWatchlist,
      { accountId: string; watchlistId: string; symbol: string }
    >({
      query: ({ accountId, watchlistId, symbol }) => ({
        url: `/broker/api/v1/trading/accounts/${encodeURIComponent(accountId)}/watchlists/${encodeURIComponent(watchlistId)}`,
        method: "POST",
        body: { symbol },
      }),
      invalidatesTags: ["Watchlist"],
    }),
    removeWatchlistAsset: builder.mutation<
      null,
      { accountId: string; watchlistId: string; symbol: string }
    >({
      query: ({ accountId, watchlistId, symbol }) => ({
        url: `/broker/api/v1/trading/accounts/${encodeURIComponent(accountId)}/watchlists/${encodeURIComponent(watchlistId)}/${encodeURIComponent(symbol)}`,
        method: "DELETE",
        responseHandler: async (response) => {
          await response.text();
          return null;
        },
      }),
      invalidatesTags: ["Watchlist"],
    }),
  }),
});

export const {
  useGetAccountsQuery,
  useGetTradingAccountQuery,
  useGetAssetsQuery,
  useGetAssetQuery,
  useGetMarketClockQuery,
  useGetPositionsQuery,
  useGetPortfolioHistoryQuery,
  useGetOrdersQuery,
  useCreateOrderMutation,
  useGetWatchlistsQuery,
  useGetWatchlistQuery,
  useCreateWatchlistMutation,
  useAddWatchlistAssetMutation,
  useRemoveWatchlistAssetMutation,
} = brokerApi;

export const getApiErrorMessage = (error: unknown): string => {
  if (typeof error === "object" && error !== null && "data" in error) {
    const data = error.data;
    if (typeof data === "string") return data;
    if (typeof data === "object" && data !== null) {
      if ("message" in data && typeof data.message === "string")
        return data.message;
      if ("detail" in data && typeof data.detail === "string")
        return data.detail;
      if ("title" in data && typeof data.title === "string")
        return data.title;
    }
  }

  if (typeof error === "object" && error !== null && "error" in error) {
    const message = error.error;
    if (typeof message === "string") return message;
  }

  if (error instanceof Error) return error.message;
  return "The request could not be completed.";
};

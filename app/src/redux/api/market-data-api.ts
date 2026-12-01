import { createApi } from "@reduxjs/toolkit/query/react";
import type { FetchBaseQueryError } from "@reduxjs/toolkit/query";
import { createAuthenticatedBaseQuery } from "./base-service";

// Types mirror market-data-api.openapi.json (Alpaca Market Data API v1.1).

export interface StockBar {
  /** RFC-3339 timestamp */
  t: string;
  o: number;
  h: number;
  l: number;
  c: number;
  v: number;
  n: number;
  vw: number;
}

export interface StockTrade {
  t: string;
  p: number;
  s: number;
  x: string;
}

export interface StockQuote {
  t: string;
  ap: number;
  as: number;
  bp: number;
  bs: number;
}

export interface StockSnapshot {
  latestTrade?: StockTrade;
  latestQuote?: StockQuote;
  minuteBar?: StockBar;
  dailyBar?: StockBar;
  prevDailyBar?: StockBar;
}

export type StockSnapshots = Record<string, StockSnapshot>;

export interface Mover {
  symbol: string;
  percent_change: number;
  change: number;
  price: number;
}

export interface MoversResponse {
  gainers: Mover[];
  losers: Mover[];
  market_type: "stocks" | "crypto";
  last_updated: string;
}

export interface MostActive {
  symbol: string;
  volume: number;
  trade_count: number;
}

export interface MostActivesResponse {
  most_actives: MostActive[];
  last_updated: string;
}

export interface NewsImage {
  size: "thumb" | "small" | "large";
  url: string;
}

export interface NewsArticle {
  id: number;
  headline: string;
  author: string;
  created_at: string;
  updated_at: string;
  summary: string;
  content: string;
  images: NewsImage[];
  symbols: string[];
  source: string;
  url?: string | null;
}

// ---- Google News (our own endpoints, market-data-own-endpoints.openapi.json) ----

/** One article from the Google News RSS feeds. `url` redirects to the publisher. */
export interface GoogleNewsArticle {
  /** Headline, without Google's " - Publisher" suffix. */
  title: string;
  url: string;
  source: string | null;
  source_url: string | null;
  /** UTC date-time. */
  published_at: string | null;
  /** Stable Google article id, for de-duplicating across symbols. */
  id: string | null;
}

/** News for one symbol. When its feed failed, `articles` is empty and `error` is set. */
export interface SymbolNews {
  symbol: string;
  query: string;
  articles: GoogleNewsArticle[];
  error: string | null;
}

interface GoogleNewsResponse {
  news: SymbolNews[];
}

interface NewsFeedResponse {
  feed: string;
  articles: GoogleNewsArticle[];
}

export const NEWS_TOPICS = [
  "business",
  "technology",
  "world",
  "nation",
  "science",
  "health",
  "entertainment",
  "sports",
] as const;
export type NewsTopic = (typeof NEWS_TOPICS)[number];

/** `12h`, `1d`, `7d`, ... (1-999 hours or days). */
export type NewsWindow = `${number}${"h" | "d"}`;

export type SymbolNewsRequest = {
  symbols: string[];
  /** Articles per symbol, 1-50 (default 10). */
  limit?: number;
  when?: NewsWindow;
  /** One publisher domain, e.g. `reuters.com`. */
  site?: string;
};

/** The symbol-news endpoint accepts at most this many symbols per request. */
const NEWS_SYMBOLS_PER_REQUEST = 10;
const clampNewsLimit = (limit: number | undefined) =>
  limit === undefined ? undefined : Math.min(Math.max(Math.floor(limit), 1), 50);

interface NewsResponse {
  news: NewsArticle[];
  next_page_token: string | null;
}

interface StockBarsPage {
  bars: Record<string, StockBar[] | undefined>;
  next_page_token: string | null;
}

export type StockBarsRequest = {
  symbols: string[];
  /** e.g. `5Min`, `1Hour`, `1Day`, `1Week`, `1Month` */
  timeframe: string;
  /** RFC-3339 or YYYY-MM-DD */
  start: string;
  end?: string;
};

/**
 * Optional stock feed (`iex`, `sip`, `delayed_sip`, ...). Leave unset to use the
 * account default. Free Alpaca plans need `iex` for recent data.
 */
const stockFeed = import.meta.env.VITE_MARKET_DATA_FEED as string | undefined;
const historicalFeeds = new Set(["iex", "sip", "otc", "boats"]);
const historicalFeed =
  stockFeed && historicalFeeds.has(stockFeed) ? stockFeed : undefined;

/** Symbols per snapshot request when fetching large symbol lists. */
const SNAPSHOT_BATCH_SIZE = 100;

/** Stop paging bars after this many pages to bound a single chart request. */
const MAX_BAR_PAGES = 10;

const symbolsParam = (symbols: string[]) =>
  [...new Set(symbols.map((symbol) => symbol.toUpperCase()))].sort().join(",");

export const marketDataApi = createApi({
  reducerPath: "marketDataApi",
  baseQuery: createAuthenticatedBaseQuery({
    baseUrl: import.meta.env.VITE_API_BASE_URL + '/markets',
    baseUrlEnvName: "VITE_MARKET_DATA_API_BASE_URL",
    audience:
      import.meta.env.VITE_MARKET_DATA_AUDIENCE || import.meta.env.VITE_AUDIENCE,
  }),
  endpoints: (builder) => ({
    getStockSnapshots: builder.query<StockSnapshots, string[]>({
      query: (symbols) => ({
        url: "/api/v2/stocks/snapshots",
        params: { symbols: symbolsParam(symbols), ...(stockFeed ? { feed: stockFeed } : {}) },
      }),
    }),
    /**
     * Snapshots for many symbols (screener / search results), fetched in
     * parallel batches so the symbols query string stays a safe length.
     * Returns whatever batches succeeded; fails only if every batch fails.
     */
    getStockSnapshotsBatched: builder.query<StockSnapshots, string[]>({
      async queryFn(symbols, _api, _extra, baseQuery) {
        const unique = [...new Set(symbols.map((symbol) => symbol.toUpperCase()))].sort();
        if (unique.length === 0) return { data: {} };

        const batches: string[][] = [];
        for (let index = 0; index < unique.length; index += SNAPSHOT_BATCH_SIZE)
          batches.push(unique.slice(index, index + SNAPSHOT_BATCH_SIZE));

        const results = await Promise.all(
          batches.map((batch) =>
            baseQuery({
              url: "/api/v2/stocks/snapshots",
              params: { symbols: batch.join(","), ...(stockFeed ? { feed: stockFeed } : {}) },
            }),
          ),
        );

        const snapshots: StockSnapshots = {};
        let firstError: FetchBaseQueryError | undefined;
        for (const result of results) {
          if (result.error) firstError ??= result.error as FetchBaseQueryError;
          else Object.assign(snapshots, result.data as StockSnapshots);
        }
        if (firstError && Object.keys(snapshots).length === 0) return { error: firstError };
        return { data: snapshots };
      },
    }),
    getStockSnapshot: builder.query<StockSnapshot, string>({
      query: (symbol) => ({
        url: `/api/v2/stocks/${encodeURIComponent(symbol)}/snapshot`,
        params: stockFeed ? { feed: stockFeed } : undefined,
      }),
    }),
    /** Bars for one or more symbols, following `next_page_token`. */
    getStockBars: builder.query<Record<string, StockBar[]>, StockBarsRequest>({
      async queryFn({ symbols, timeframe, start, end }, _api, _extra, baseQuery) {
        const bars: Record<string, StockBar[]> = {};
        let pageToken: string | null = null;

        for (let page = 0; page < MAX_BAR_PAGES; page += 1) {
          const result = await baseQuery({
            url: "/api/v2/stocks/bars",
            params: {
              symbols: symbolsParam(symbols),
              timeframe,
              start,
              ...(end ? { end } : {}),
              limit: 10000,
              adjustment: "split",
              ...(historicalFeed ? { feed: historicalFeed } : {}),
              ...(pageToken ? { page_token: pageToken } : {}),
            },
          });
          if (result.error) return { error: result.error as FetchBaseQueryError };

          const data = result.data as StockBarsPage;
          Object.entries(data.bars ?? {}).forEach(([symbol, symbolBars]) => {
            bars[symbol] = [...(bars[symbol] ?? []), ...(symbolBars ?? [])];
          });
          pageToken = data.next_page_token;
          if (!pageToken) break;
        }

        return { data: bars };
      },
    }),
    getMovers: builder.query<MoversResponse, number | void>({
      query: (top = 10) => ({
        url: "/api/v1beta1/screener/stocks/movers",
        params: { top },
      }),
    }),
    getMostActives: builder.query<
      MostActivesResponse,
      { by?: "volume" | "trades"; top?: number } | void
    >({
      query: ({ by = "volume", top = 10 } = {}) => ({
        url: "/api/v1beta1/screener/stocks/most-actives",
        params: { by, top },
      }),
    }),
    getNews: builder.query<NewsArticle[], { symbols?: string[]; limit?: number } | void>({
      query: ({ symbols, limit = 10 } = {}) => ({
        url: "/api/v1beta1/news",
        params: {
          limit,
          exclude_contentless: false,
          ...(symbols?.length ? { symbols: symbolsParam(symbols) } : {}),
        },
      }),
      transformResponse: (response: NewsResponse) => response.news ?? [],
    }),
    /**
     * Google News for each symbol, in request order. Lists over 10 symbols are
     * split into parallel requests. A symbol whose feed failed comes back with
     * `error` set; the query fails only if every request fails.
     */
    getSymbolNews: builder.query<SymbolNews[], SymbolNewsRequest>({
      async queryFn({ symbols, limit, when, site }, _api, _extra, baseQuery) {
        const unique = [...new Set(symbols.map((symbol) => symbol.trim().toUpperCase()).filter(Boolean))];
        if (unique.length === 0) return { data: [] };

        const batches: string[][] = [];
        for (let index = 0; index < unique.length; index += NEWS_SYMBOLS_PER_REQUEST)
          batches.push(unique.slice(index, index + NEWS_SYMBOLS_PER_REQUEST));

        const results = await Promise.all(
          batches.map((batch) =>
            baseQuery({
              url: "/api/v1/news/google",
              params: {
                symbols: batch.join(","),
                ...(clampNewsLimit(limit) ? { limit: clampNewsLimit(limit) } : {}),
                ...(when ? { when } : {}),
                ...(site ? { site } : {}),
              },
            }),
          ),
        );

        const news: SymbolNews[] = [];
        let firstError: FetchBaseQueryError | undefined;
        results.forEach((result, index) => {
          if (result.error) {
            firstError ??= result.error as FetchBaseQueryError;
            batches[index].forEach((symbol) =>
              news.push({ symbol, query: `${symbol} stock`, articles: [], error: "News is unavailable right now." }),
            );
          } else {
            news.push(...((result.data as GoogleNewsResponse).news ?? []));
          }
        });
        if (firstError && news.every((entry) => entry.error)) return { error: firstError };
        return { data: news };
      },
      keepUnusedDataFor: 5 * 60,
    }),
    /** Google News front page (general news, not only markets). */
    getTopNews: builder.query<GoogleNewsArticle[], number | void>({
      query: (limit) => ({
        url: "/api/v1/news/google/top",
        params: clampNewsLimit(limit ?? undefined) ? { limit: clampNewsLimit(limit ?? undefined) } : undefined,
      }),
      transformResponse: (response: NewsFeedResponse) => response.articles ?? [],
      keepUnusedDataFor: 5 * 60,
    }),
    /** Top stories of one Google News section; `business` for markets and the economy. */
    getTopicNews: builder.query<GoogleNewsArticle[], { topic: NewsTopic; limit?: number }>({
      query: ({ topic, limit }) => ({
        url: `/api/v1/news/google/topics/${encodeURIComponent(topic)}`,
        params: clampNewsLimit(limit) ? { limit: clampNewsLimit(limit) } : undefined,
      }),
      transformResponse: (response: NewsFeedResponse) => response.articles ?? [],
      keepUnusedDataFor: 5 * 60,
    }),
    /** Company logo as an object URL usable in `<img src>`. */
    getLogo: builder.query<string, string>({
      query: (symbol) => ({
        url: `/api/v1beta1/logos/${encodeURIComponent(symbol)}`,
        params: { placeholder: false },
        headers: { Accept: "image/png" },
        responseHandler: async (response) =>
          response.ok ? URL.createObjectURL(await response.blob()) : response.text(),
      }),
      keepUnusedDataFor: 60 * 60,
    }),
  }),
});

export const {
  useGetStockSnapshotsQuery,
  useGetStockSnapshotsBatchedQuery,
  useGetStockSnapshotQuery,
  useGetStockBarsQuery,
  useGetMoversQuery,
  useGetMostActivesQuery,
  useGetNewsQuery,
  useGetSymbolNewsQuery,
  useGetTopNewsQuery,
  useGetTopicNewsQuery,
  useGetLogoQuery,
} = marketDataApi;

import { ArrowUpRight, Newspaper, Plus, RefreshCw, X } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Segmented } from "../../components/account/account-ui";
import { AssetLogo } from "../../components/markets/asset-logo";
import { LiveTv } from "../../components/markets/live-tv";
import { BLOOMBERG_TV } from "../../lib/live-tv";
import { NewsItem } from "../../components/markets/news-list";
import {
  getApiErrorMessage,
  useGetPositionsQuery,
  useGetWatchlistQuery,
  useGetWatchlistsQuery,
} from "../../redux/api/broker-api";
import {
  NEWS_TOPICS,
  useGetSymbolNewsQuery,
  useGetTopNewsQuery,
  useGetTopicNewsQuery,
  type GoogleNewsArticle,
  type NewsTopic,
} from "../../redux/api/market-data-api";
import { useBrokerAccount } from "../../redux/api/use-broker-account";
import {
  dedupeArticles,
  formatArticleAge,
  mergeSymbolNews,
  newsWindows,
  pageTopics,
  safeUrl,
  topicLabels,
  type NewsWindowOption,
} from "./news-model";
import "./news.css";

type Feed = NewsTopic | "top";

const FEED_LIMIT = 30;
/** Articles per ticker when showing all of "your stocks" at once. */
const PER_SYMBOL_LIMIT = 5;
/** Articles when one ticker is selected. */
const FOCUSED_LIMIT = 25;
/** Cap on tickers pulled from positions + watchlist. */
const MAX_TRACKED = 30;
const REFRESH_MS = 5 * 60_000;
/** Remembers whether the live TV player was left in theater (full-width) mode. */
const THEATER_KEY = "news.liveTv.theater";
const SUGGESTED = ["SPY", "AAPL", "NVDA", "MSFT", "TSLA", "AMZN"];
const TICKER_PATTERN = /^[A-Z][A-Z0-9.]{0,9}(\/[A-Z]{2,5})?$/;

const isFeed = (value: string | null): value is Feed =>
  value === "top" || (NEWS_TOPICS as readonly string[]).includes(value ?? "");
const isWindow = (value: string | null): value is NewsWindowOption["value"] =>
  newsWindows.some((option) => option.value === value);

const sourceInitial = (source: string | null) => (source?.trim()[0] ?? "N").toUpperCase();

const ArticleByline = ({ article }: { article: GoogleNewsArticle }) => (
  <p className="news-byline">
    <span className="news-source-mark" aria-hidden="true">{sourceInitial(article.source)}</span>
    {article.source && <span>{article.source}</span>}
    {article.published_at && (
      <time dateTime={article.published_at}>{formatArticleAge(article.published_at)}</time>
    )}
  </p>
);

/** Card for the lead and secondary stories; the whole card is the link. */
const StoryCard = ({ article, lead = false }: { article: GoogleNewsArticle; lead?: boolean }) => {
  const href = safeUrl(article.url);
  const body = (
    <>
      <ArticleByline article={article} />
      {lead ? <h2>{article.title}</h2> : <h3>{article.title}</h3>}
      {href && (
        <span className="news-read">
          Read story <ArrowUpRight aria-hidden="true" />
        </span>
      )}
    </>
  );
  const className = lead ? "news-card news-lead" : "news-card";
  return href ? (
    <a className={className} href={href} target="_blank" rel="noopener noreferrer">
      {body}
    </a>
  ) : (
    <div className={className}>{body}</div>
  );
};

export default function News() {
  const [searchParams, setSearchParams] = useSearchParams();
  const feedParam = searchParams.get("feed");
  const feed: Feed = isFeed(feedParam) ? feedParam : "business";
  const focusParam = searchParams.get("t")?.toUpperCase() ?? "";
  const focus = TICKER_PATTERN.test(focusParam) ? focusParam : "";
  const whenParam = searchParams.get("when");
  const when = isWindow(whenParam) ? whenParam : "";

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  };

  // ---- Headlines (Google News sections) ---------------------------------
  const topicQuery = useGetTopicNewsQuery(
    { topic: feed === "top" ? "business" : feed, limit: FEED_LIMIT },
    { skip: feed === "top", pollingInterval: REFRESH_MS },
  );
  const topQuery = useGetTopNewsQuery(FEED_LIMIT, { skip: feed !== "top", pollingInterval: REFRESH_MS });
  const headlinesQuery = feed === "top" ? topQuery : topicQuery;
  const headlines = useMemo(() => dedupeArticles(headlinesQuery.data), [headlinesQuery.data]);
  const [lead, ...rest] = headlines;
  const secondary = rest.slice(0, 4);
  const more = rest.slice(4);

  // ---- Your stocks: positions, then watchlist ---------------------------
  const { accountId } = useBrokerAccount();
  const { data: positions = [] } = useGetPositionsQuery(accountId ?? "", { skip: !accountId });
  const { data: watchlists = [] } = useGetWatchlistsQuery(accountId ?? "", { skip: !accountId });
  const firstWatchlistId = watchlists[0]?.id;
  const { data: watchlist } = useGetWatchlistQuery(
    { accountId: accountId ?? "", watchlistId: firstWatchlistId ?? "" },
    { skip: !accountId || !firstWatchlistId },
  );
  const tracked = useMemo(
    () =>
      [...new Set([...positions.map((p) => p.symbol), ...(watchlist?.assets ?? []).map((a) => a.symbol)])].slice(
        0,
        MAX_TRACKED,
      ),
    [positions, watchlist],
  );
  const chips = focus && !tracked.includes(focus) ? [focus, ...tracked] : tracked;

  const stockSymbols = focus ? [focus] : tracked;
  const stockNewsQuery = useGetSymbolNewsQuery(
    {
      symbols: stockSymbols,
      limit: focus ? FOCUSED_LIMIT : PER_SYMBOL_LIMIT,
      when: when || undefined,
    },
    { skip: stockSymbols.length === 0, pollingInterval: REFRESH_MS },
  );
  const stockArticles = useMemo(() => mergeSymbolNews(stockNewsQuery.data), [stockNewsQuery.data]);
  const failedSymbols = (stockNewsQuery.data ?? []).filter((entry) => entry.error).map((entry) => entry.symbol);

  const [theater, setTheater] = useState(() => localStorage.getItem(THEATER_KEY) === "1");
  const changeTheater = (value: boolean) => {
    setTheater(value);
    localStorage.setItem(THEATER_KEY, value ? "1" : "0");
  };

  const [tickerInput, setTickerInput] = useState("");
  const [tickerError, setTickerError] = useState("");
  const submitTicker = (event: FormEvent) => {
    event.preventDefault();
    const symbol = tickerInput.trim().toUpperCase();
    if (!symbol) return;
    if (!TICKER_PATTERN.test(symbol)) {
      setTickerError("Enter a ticker like AAPL or BRK.B.");
      return;
    }
    setTickerError("");
    setTickerInput("");
    setParam("t", symbol);
  };

  const updatedAt = headlinesQuery.fulfilledTimeStamp;
  const refresh = () => {
    void headlinesQuery.refetch();
    if (stockSymbols.length) void stockNewsQuery.refetch();
  };
  const isRefreshing = headlinesQuery.isFetching || stockNewsQuery.isFetching;

  return (
    <div className="page-wrap news-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Newsroom</p>
          <h1>News</h1>
          <p className="subheading">Business headlines and the latest on your stocks, refreshed every few minutes.</p>
        </div>
        <div className="news-heading-actions">
          {updatedAt && (
            <span className="news-updated">
              Updated {new Date(updatedAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
            </span>
          )}
          <button type="button" className="news-refresh" onClick={refresh} disabled={isRefreshing}>
            <RefreshCw className={isRefreshing ? "spinning" : undefined} aria-hidden="true" />
            Refresh
          </button>
        </div>
      </div>

      <div className="news-feeds" role="tablist" aria-label="Headline section">
        {pageTopics.map((topic) => (
          <button
            key={topic}
            type="button"
            role="tab"
            aria-selected={feed === topic}
            className={feed === topic ? "active" : ""}
            onClick={() => setParam("feed", topic === "business" ? "" : topic)}
          >
            {topicLabels[topic]}
          </button>
        ))}
        <button
          type="button"
          role="tab"
          aria-selected={feed === "top"}
          className={feed === "top" ? "active" : ""}
          onClick={() => setParam("feed", "top")}
        >
          Top stories
        </button>
      </div>

      <div className={theater ? "news-layout theater" : "news-layout"}>
        <section aria-label={`${feed === "top" ? "Top stories" : topicLabels[feed]} headlines`}>
          {headlinesQuery.isLoading ? (
            <div className="news-skeleton" role="status" aria-label="Loading headlines">
              <div className="news-card news-lead" />
              <div className="news-grid">
                {[0, 1, 2, 3].map((index) => <div className="news-card" key={index} />)}
              </div>
            </div>
          ) : headlinesQuery.error ? (
            <p className="panel news-message error-message" role="alert">
              Couldn't load headlines: {getApiErrorMessage(headlinesQuery.error)}
            </p>
          ) : !lead ? (
            <p className="panel news-message">No headlines right now. Try another section.</p>
          ) : (
            <>
              <StoryCard article={lead} lead />
              {secondary.length > 0 && (
                <div className="news-grid">
                  {secondary.map((article) => (
                    <StoryCard key={article.id ?? article.url} article={article} />
                  ))}
                </div>
              )}
              {more.length > 0 && (
                <div className="panel news-more">
                  <p className="eyebrow">More headlines</p>
                  <ul className="news-list">
                    {more.map((article) => (
                      <NewsItem key={article.id ?? article.url} article={{ ...article, symbols: [] }} />
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </section>

        <div className="news-side">
          <LiveTv channel={BLOOMBERG_TV} theater={theater} onTheaterChange={changeTheater} />

          <aside className="panel news-stocks" aria-label="News for your stocks">
            <div className="news-stocks-heading">
              <div>
                <p className="eyebrow">Your stocks</p>
                <h2>{focus ? <Link to={`/markets/${encodeURIComponent(focus)}`}>{focus}</Link> : "Holdings & watchlist"}</h2>
              </div>
              {focus && <AssetLogo symbol={focus} />}
            </div>

            <form className="news-ticker-form" onSubmit={submitTicker}>
              <input
                value={tickerInput}
                onChange={(event) => {
                  setTickerInput(event.target.value.toUpperCase());
                  setTickerError("");
                }}
                placeholder="Any ticker, e.g. AMD"
                aria-label="Show news for a ticker"
                aria-invalid={Boolean(tickerError)}
                maxLength={16}
                autoComplete="off"
                spellCheck={false}
              />
              <button type="submit" aria-label="Show news for this ticker">
                <Plus aria-hidden="true" />
              </button>
            </form>
            {tickerError && <p className="news-ticker-error" role="alert">{tickerError}</p>}

            {chips.length > 0 && (
              <div className="news-chips" role="group" aria-label="Filter by ticker">
                {tracked.length > 0 && (
                  <button type="button" className={!focus ? "active" : ""} onClick={() => setParam("t", "")}>
                    All
                  </button>
                )}
                {chips.map((symbol) => (
                  <button
                    key={symbol}
                    type="button"
                    className={focus === symbol ? "active" : ""}
                    aria-pressed={focus === symbol}
                    onClick={() => setParam("t", focus === symbol ? "" : symbol)}
                  >
                    {symbol}
                    {focus === symbol && !tracked.includes(symbol) && <X aria-label="Remove" />}
                  </button>
                ))}
              </div>
            )}

            <Segmented
              label="Published within"
              options={newsWindows}
              value={when}
              onChange={(value) => setParam("when", value)}
            />

            {stockSymbols.length === 0 ? (
              <div className="news-stocks-empty">
                <Newspaper aria-hidden="true" />
                <p>
                  {accountId
                    ? "Buy a stock or add one to your watchlist to follow its news here, or look up any ticker:"
                    : "Look up news for any ticker:"}
                </p>
                <div className="news-chips">
                  {SUGGESTED.map((symbol) => (
                    <button key={symbol} type="button" onClick={() => setParam("t", symbol)}>
                      {symbol}
                    </button>
                  ))}
                </div>
              </div>
            ) : stockNewsQuery.isLoading ? (
              <p className="market-list-status" role="status">Loading news...</p>
            ) : stockNewsQuery.error ? (
              <p className="market-list-status error-message" role="alert">
                Couldn't load news: {getApiErrorMessage(stockNewsQuery.error)}
              </p>
            ) : (
              <>
                {failedSymbols.length > 0 && (
                  <p className="news-partial">News is unavailable right now for {failedSymbols.join(", ")}.</p>
                )}
                {stockArticles.length === 0 ? (
                  <p className="market-list-status">
                    No news{when ? " in this time window" : ""} for {focus || "your stocks"}.
                  </p>
                ) : (
                  <ul className="news-list">
                    {stockArticles.map((article) => (
                      <NewsItem key={article.id ?? article.url} article={article} />
                    ))}
                  </ul>
                )}
              </>
            )}
          </aside>
        </div>
      </div>

      <p className="news-attribution">
        Headlines from Google News. Links open the publisher's article in a new tab.
      </p>
    </div>
  );
}

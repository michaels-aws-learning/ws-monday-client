import { Link } from "react-router-dom";
import { getApiErrorMessage } from "../../redux/api/broker-api";
import {
  useGetSymbolNewsQuery,
  useGetTopicNewsQuery,
  type NewsTopic,
  type NewsWindow,
} from "../../redux/api/market-data-api";
import {
  dedupeArticles,
  formatArticleAge,
  mergeSymbolNews,
  safeUrl,
  type TaggedArticle,
} from "../../pages/news/news-model";
import "./market-widgets.css";

export const NewsItem = ({ article, linkSymbols = true }: { article: TaggedArticle; linkSymbols?: boolean }) => {
  const href = safeUrl(article.url);
  return (
    <li>
      {href ? (
        <a href={href} target="_blank" rel="noopener noreferrer">
          {article.title}
        </a>
      ) : (
        <strong>{article.title}</strong>
      )}
      <div className="news-meta">
        {article.source && <span>{article.source}</span>}
        {article.published_at && (
          <time dateTime={article.published_at}>{formatArticleAge(article.published_at)}</time>
        )}
        {article.symbols.slice(0, 4).map((symbol) =>
          linkSymbols ? (
            <Link className="news-symbol" key={symbol} to={`/markets/${encodeURIComponent(symbol)}`}>
              {symbol}
            </Link>
          ) : (
            <span className="news-symbol" key={symbol}>{symbol}</span>
          ),
        )}
      </div>
    </li>
  );
};

type NewsListProps = {
  /** News for these tickers. Without symbols, shows a Google News section. */
  symbols?: string[];
  /** Section shown when no symbols are given (default `business`). */
  topic?: NewsTopic;
  limit?: number;
  when?: NewsWindow;
};

export const NewsList = ({ symbols, topic = "business", limit = 6, when }: NewsListProps) => {
  const hasSymbols = Boolean(symbols?.length);
  const symbolNews = useGetSymbolNewsQuery(
    { symbols: symbols ?? [], limit, when },
    { skip: !hasSymbols, pollingInterval: 5 * 60_000 },
  );
  const topicNews = useGetTopicNewsQuery({ topic, limit }, { skip: hasSymbols, pollingInterval: 5 * 60_000 });
  const { isLoading, error } = hasSymbols ? symbolNews : topicNews;

  const articles: TaggedArticle[] = hasSymbols
    ? mergeSymbolNews(symbolNews.data).slice(0, limit)
    : dedupeArticles(topicNews.data)
        .slice(0, limit)
        .map((article) => ({ ...article, symbols: [] }));

  if (isLoading) return <p className="market-list-status" role="status">Loading news...</p>;
  if (error)
    return (
      <p className="market-list-status error-message" role="alert">
        Couldn't load news: {getApiErrorMessage(error)}
      </p>
    );
  if (articles.length === 0) return <p className="market-list-status">No recent news.</p>;

  return (
    <ul className="news-list">
      {articles.map((article) => (
        <NewsItem key={article.id ?? article.url} article={article} />
      ))}
    </ul>
  );
};

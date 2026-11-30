import { getApiErrorMessage } from "../../redux/api/broker-api";
import { useGetNewsQuery, type NewsArticle } from "../../redux/api/market-data-api";
import { formatNewsAge } from "../../pages/markets/market-data";
import "./market-widgets.css";

/** Strips any HTML from a summary so it renders as plain text. */
const plainText = (html: string) =>
  new DOMParser().parseFromString(html, "text/html").body.textContent ?? "";

const NewsItem = ({ article, showSummary }: { article: NewsArticle; showSummary: boolean }) => {
  const summary = showSummary ? plainText(article.summary).trim() : "";
  return (
    <li>
      {article.url ? (
        <a href={article.url} target="_blank" rel="noopener noreferrer">
          {article.headline}
        </a>
      ) : (
        <strong>{article.headline}</strong>
      )}
      {summary && <p>{summary}</p>}
      <div className="news-meta">
        <span>{article.source}</span>
        <span>{formatNewsAge(article.created_at)}</span>
        {article.symbols.slice(0, 4).map((symbol) => (
          <span className="news-symbol" key={symbol}>{symbol}</span>
        ))}
      </div>
    </li>
  );
};

type NewsListProps = {
  symbols?: string[];
  limit?: number;
  showSummary?: boolean;
};

export const NewsList = ({ symbols, limit = 6, showSummary = true }: NewsListProps) => {
  const { data: news = [], isLoading, error } = useGetNewsQuery({ symbols, limit });

  if (isLoading) return <p className="market-list-status" role="status">Loading news...</p>;
  if (error)
    return (
      <p className="market-list-status error-message" role="alert">
        Couldn't load news: {getApiErrorMessage(error)}
      </p>
    );
  if (news.length === 0) return <p className="market-list-status">No recent news.</p>;

  return (
    <ul className="news-list">
      {news.map((article) => (
        <NewsItem key={article.id} article={article} showSummary={showSummary} />
      ))}
    </ul>
  );
};

import { ExternalLink } from "lucide-react";
import { Link } from "react-router-dom";
import { getApiErrorMessage } from "../../../redux/api/broker-api";
import { useGetTopicNewsQuery } from "../../../redux/api/market-data-api";
import { dedupeArticles, formatArticleAge, safeUrl } from "../../../pages/news/news-model";

/** Top three business headlines, linking through to the News page. */
export const MarketBrief = () => {
  const { data, isLoading, error } = useGetTopicNewsQuery(
    { topic: "business", limit: 6 },
    { pollingInterval: 5 * 60_000 },
  );
  const news = dedupeArticles(data).slice(0, 3);

  return (
    <section className="news-strip">
      <div className="news-title">
        <span className="eyebrow">Market brief</span>
        <strong>
          <Link to="/news">Latest news</Link>
        </strong>
      </div>
      {isLoading ? (
        <div className="news-item"><p role="status">Loading news...</p></div>
      ) : error ? (
        <div className="news-item">
          <p className="error-message" role="alert">{getApiErrorMessage(error)}</p>
        </div>
      ) : news.length === 0 ? (
        <div className="news-item"><p>No recent news.</p></div>
      ) : (
        news.map((article, index) => {
          const href = safeUrl(article.url);
          return (
            <div className="news-item" key={article.id ?? article.url}>
              <span className={index % 2 ? "news-tag green" : "news-tag"}>
                {(article.source ?? "News").toUpperCase()}
              </span>
              <p title={article.title}>
                {article.title}{" "}
                {article.published_at && <small>· {formatArticleAge(article.published_at)}</small>}
              </p>
              {href && (
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Open article: ${article.title}`}
                >
                  <ExternalLink />
                </a>
              )}
            </div>
          );
        })
      )}
    </section>
  );
};

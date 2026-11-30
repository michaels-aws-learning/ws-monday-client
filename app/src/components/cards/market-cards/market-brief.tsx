import { ExternalLink } from "lucide-react";
import { Link } from "react-router-dom";
import { getApiErrorMessage } from "../../../redux/api/broker-api";
import { useGetNewsQuery } from "../../../redux/api/market-data-api";
import { formatNewsAge } from "../../../pages/markets/market-data";

export const MarketBrief = () => {
  const { data: news = [], isLoading, error } = useGetNewsQuery({ limit: 3 });

  return (
    <section className="news-strip">
      <div className="news-title">
        <span className="eyebrow">Market brief</span>
        <strong>
          <Link to="/markets">Latest news</Link>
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
        news.map((article, index) => (
          <div className="news-item" key={article.id}>
            <span className={index % 2 ? "news-tag green" : "news-tag"}>
              {article.symbols[0] ?? article.source.toUpperCase()}
            </span>
            <p title={article.headline}>
              {article.headline}{" "}
              <small>· {formatNewsAge(article.created_at)}</small>
            </p>
            {article.url && (
              <a
                href={article.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open article: ${article.headline}`}
              >
                <ExternalLink />
              </a>
            )}
          </div>
        ))
      )}
    </section>
  );
};

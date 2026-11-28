import { Info } from "lucide-react";

export const MarketBrief = () => (
  <section className="news-strip">
    <div className="news-title">
      <span className="eyebrow">Broker data</span>
      <strong>Connected services</strong>
    </div>
    <div className="news-item">
      <span className="news-tag">ASSETS</span>
      <p>Asset metadata is loaded from the broker API.</p>
      <Info />
    </div>
    <div className="news-item">
      <span className="news-tag green">LIMITATION</span>
      <p>Quotes, news, and company fundamentals are not available in this API.</p>
      <Info />
    </div>
  </section>
);
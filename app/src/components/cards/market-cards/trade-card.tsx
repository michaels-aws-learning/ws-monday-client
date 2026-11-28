import { ChevronRight, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "../../ui/button";

export const TradeCard = () => (
  <section className="panel order-panel">
    <div className="panel-heading">
      <div>
        <p className="eyebrow">Make a move</p>
        <h2>Trade</h2>
      </div>
    </div>
    <div className="trade-tabs">
      <span className="trade-tab active">Broker orders</span>
    </div>
    <p>
      Select an asset to review a market or limit order and submit it to your
      brokerage account.
    </p>
    <Button
      className="review-button"
      render={<Link to="/markets" />}
    >
      Browse assets <ChevronRight />
    </Button>
    <div className="secure-note">
      <ShieldCheck /> Orders are submitted to your broker for execution.
    </div>
  </section>
);

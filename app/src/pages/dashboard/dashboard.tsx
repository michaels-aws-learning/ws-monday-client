import { MarketBrief } from "../../components/cards/market-cards/market-brief";
import { TradeCard } from "../../components/cards/market-cards/trade-card";
import { WatchlistCard } from "../../components/cards/market-cards/watchlist-card";
import { PortfolioCard } from "../../components/cards/portfolio-cards/portfolio-card";
import { SummaryCards } from "../../components/cards/portfolio-cards/summary-card";
import { useAuth0 } from "@auth0/auth0-react";
import NotAuthenticated from "../no-auth/not-authenticated";
import { Button } from "../../components/ui/button";
import { AddFundsSheet } from "../../components/funding/add-funds-sheet";
import { useBrokerAccount } from "../../redux/api/use-broker-account";
import { useState } from "react";

export default function Dashboard() {
  const {
    user,
    isLoading,
    isAuthenticated,
  } = useAuth0();
  const { accountId } = useBrokerAccount();
  const [isAddFundsOpen, setIsAddFundsOpen] = useState(false);

  if (isLoading) {
    return <div className="auth-loading">Loading your workspace...</div>;
  }
  
  else if (!isAuthenticated) {
    return <NotAuthenticated />;
  }

  return (
    <>
      <div className="page-wrap">
        <div className="page-heading">
          <div>
            <p className="eyebrow">
              {new Date().toLocaleDateString("en-US", {
                weekday: "long",
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
            </p>
            <h1>
              Good morning, {user?.name} <span>✦</span>
            </h1>
            <p className="subheading">Here&apos;s your financial pulse.</p>
          </div>
          <Button
            className="deposit-button"
            disabled={!accountId}
            title={accountId ? undefined : "Available once your brokerage account is open"}
            onClick={() => setIsAddFundsOpen(true)}
          >
            <span aria-hidden="true">+</span> Add funds
          </Button>
        </div>
        <SummaryCards />
        <div className="content-grid">
          <PortfolioCard />
          <WatchlistCard />
          <TradeCard />
        </div>
        <MarketBrief />
      </div>
      <AddFundsSheet open={isAddFundsOpen} onOpenChange={setIsAddFundsOpen} />
    </>
  );
}
import { getApiErrorMessage, useGetMarketClockQuery } from "../../redux/api/broker-api";

const phaseLabels: Record<string, string> = {
  closed: "Market closed",
  pre: "Pre-market",
  core: "Market open",
  lunch: "Market break",
  post: "After hours",
};

export const MarketTicker = () => {
  const { data, error, isLoading } = useGetMarketClockQuery();
  const clock = data?.clocks[0];
  const status = clock
    ? phaseLabels[clock.phase] ?? "Market status unavailable"
    : isLoading
      ? "Loading market status"
      : "Market status unavailable";
  const nextTransition =
    clock?.phase_until &&
    new Date(clock.phase_until).toLocaleTimeString(undefined, {
      hour: "numeric",
      minute: "2-digit",
    });

  return (
    <aside className="market-ticker" aria-label="Market status">
      <div className="ticker-track">
        <div className="ticker-item">
          <span className="ticker-symbol">MARKET STATUS</span>
          <strong>{status}</strong>
          <span className={error ? "ticker-negative" : "ticker-positive"}>
            {error
              ? getApiErrorMessage(error)
              : nextTransition
                ? `Next phase ${nextTransition}`
                : "Broker API"}
          </span>
        </div>
      </div>
    </aside>
  );
};

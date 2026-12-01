import { useEffect } from "react";
import { useGetMarketClockQuery, type BrokerMarketClock } from "./broker-api";

const US_MARKET_TIMEZONE = "America/New_York";
const POLL_MS = 60_000;

export const marketPhaseLabels: Record<string, string> = {
  closed: "Market closed",
  pre: "Pre-market",
  core: "Market open",
  lunch: "Market break",
  post: "After hours",
};

/** The US equities entry from the multi-market clock (NYSE), falling back to the first. */
const pickUsClock = (clocks?: BrokerMarketClock[]) =>
  clocks?.find((clock) => clock.market?.mic === "XNYS" || clock.market?.acronym === "NYSE") ??
  clocks?.[0];

const msUntil = (iso: string) => new Date(iso).getTime() - Date.now();

const formatMarketTime = (value: string | undefined, timeZone: string, withDay: boolean) => {
  if (!value) return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return undefined;
  const sameDay =
    date.toLocaleDateString("en-US", { timeZone }) === new Date().toLocaleDateString("en-US", { timeZone });
  return date.toLocaleString("en-US", {
    timeZone,
    ...(withDay && !sameDay ? { weekday: "short" } : {}),
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  });
};

export type MarketStatus = {
  clock?: BrokerMarketClock;
  phase?: string;
  /** "Market open", "Pre-market", … */
  label: string;
  /** e.g. "Closes 4:00 PM EST", "Opens Mon 9:30 AM EST". */
  detail?: string;
  isOpen: boolean;
  isLoading: boolean;
  error: unknown;
};

/**
 * Live US market status from the broker's market clock. Polls every minute and
 * refetches as soon as the current phase ends, so the label flips on time.
 */
export const useMarketStatus = (): MarketStatus => {
  const { data, isLoading, error, refetch } = useGetMarketClockQuery(undefined, {
    pollingInterval: POLL_MS,
    refetchOnFocus: true,
    refetchOnReconnect: true,
  });
  const clock = pickUsClock(data?.clocks);
  const phaseUntil = clock?.phase_until;

  useEffect(() => {
    if (!phaseUntil) return;
    const delay = msUntil(phaseUntil);
    // Only schedule boundaries that fall before the next regular poll.
    if (!(delay > 0 && delay < POLL_MS)) return;
    const timer = window.setTimeout(() => void refetch(), delay + 1_000);
    return () => window.clearTimeout(timer);
  }, [phaseUntil, refetch]);

  if (!clock) {
    return {
      label: isLoading ? "Loading market status" : "Market status unavailable",
      isOpen: false,
      isLoading,
      error,
    };
  }

  const timeZone = clock.market?.timezone || US_MARKET_TIMEZONE;
  const until = formatMarketTime(clock.phase_until, timeZone, true);
  const nextOpen = formatMarketTime(clock.next_market_open, timeZone, true);
  const detail =
    clock.phase === "core"
      ? `Closes ${formatMarketTime(clock.next_market_close, timeZone, true) ?? until ?? ""}`.trim()
      : clock.phase === "pre"
        ? `Opens ${until ?? nextOpen ?? ""}`.trim()
        : clock.phase === "lunch"
          ? `Resumes ${until ?? ""}`.trim()
          : clock.phase === "post"
            ? `After hours until ${until ?? ""}`.trim()
            : nextOpen
              ? `Opens ${nextOpen}`
              : until
                ? `Until ${until}`
                : undefined;

  return {
    clock,
    phase: clock.phase,
    label: marketPhaseLabels[clock.phase] ?? "Market status",
    detail,
    isOpen: clock.phase === "core",
    isLoading,
    error,
  };
};

import {
  useGetPortfolioHistoryQuery,
  useGetPositionsQuery,
  useGetTradingAccountQuery,
  type BrokerPortfolioHistory,
  type BrokerPosition,
  type BrokerTradingAccount,
} from "../../redux/api/broker-api";
import {
  formatUsd,
  nextReviewDate,
  num,
  optionLabel,
  parseTickers,
  sectorOptions,
  esgOptions,
  targetMix,
  type SavedPlan,
} from "./plan-model";

/*
 * The "Inform" level of the manager: compare the account as it is now with the
 * plan, and report drift and limit breaches. Nothing here places a trade.
 */

export type CheckStatus = "ok" | "warn" | "breach" | "info";

export type PlanCheck = {
  id: string;
  title: string;
  status: CheckStatus;
  summary: string;
  items?: string[];
};

export type Mix = { equity: number; bonds: number; cash: number };

export type PlanEvaluation = {
  checks: PlanCheck[];
  target: Mix;
  actual: Mix;
  /** Largest gap between target and actual, in percentage points. */
  maxDrift: number;
  issues: number;
};

/*
 * Positions carry no asset-class detail beyond "us_equity", so bond funds are
 * recognized from a list of common bond and T-bill ETFs. Anything else counts
 * as stock until sector/classification data is wired in.
 */
const BOND_ETFS = new Set([
  "AGG", "BND", "BNDX", "BSV", "BIV", "BLV", "BIL", "SGOV", "SHV", "SHY", "IEI", "IEF", "TLH", "TLT",
  "GOVT", "SCHZ", "SCHO", "SCHR", "SCHQ", "SPTS", "SPTI", "SPTL", "VGSH", "VGIT", "VGLT", "VCSH",
  "VCIT", "VCLT", "LQD", "IGSB", "IGIB", "HYG", "JNK", "USHY", "SHYG", "MUB", "VTEB", "TIP", "SCHP",
  "VTIP", "STIP", "JPST", "MINT", "FLOT", "USFR", "TFLO", "EMB", "VWOB", "BKLN", "SRLN", "FBND",
  "IUSB", "BOND", "TOTL", "SPAB", "SPSB", "SPIB", "SPLB", "EDV", "ZROZ", "VMBS", "MBB",
]);

/**
 * Broad, diversified stock funds. Like bond funds, these are exempt from the
 * single-position limit, which is meant for individual companies.
 */
const BROAD_FUNDS = new Set([
  "VTI", "VOO", "SPY", "IVV", "SPLG", "ITOT", "SCHB", "SCHX", "SCHK", "VV", "IWB", "IWV", "VT", "VXUS",
  "VEA", "VWO", "IEFA", "IEMG", "EFA", "EEM", "IXUS", "SCHF", "SCHE", "SPDW", "SPEM", "ACWI", "URTH",
  "QQQ", "QQQM", "DIA", "RSP", "IWM", "VB", "VO", "VXF", "IJH", "IJR", "MDY", "SCHA", "SCHM", "VTWO",
  "VUG", "VTV", "IWF", "IWD", "SCHG", "SCHV", "MGK", "SPYG", "SPYV", "VIG", "VYM", "SCHD", "DGRO",
  "NOBL", "USMV", "QUAL", "MTUM", "VNQ", "SCHH", "FZROX", "FSKAX", "FXAIX", "SWTSX", "SWPPX",
]);

const isDiversifiedFund = (symbol: string) => BROAD_FUNDS.has(symbol) || BOND_ETFS.has(symbol);

/** Common leveraged and inverse ETFs. Not exhaustive. */
const LEVERAGED_ETFS = new Set([
  "TQQQ", "SQQQ", "QLD", "QID", "SSO", "SDS", "UPRO", "SPXU", "SPXL", "SPXS", "SH", "PSQ", "DOG",
  "TNA", "TZA", "UDOW", "SDOW", "SOXL", "SOXS", "TECL", "TECS", "FAS", "FAZ", "LABU", "LABD",
  "NUGT", "DUST", "JNUG", "JDST", "UVXY", "SVXY", "VXX", "TMF", "TMV", "TBT", "UCO", "SCO", "BOIL",
  "KOLD", "YINN", "YANG", "FNGU", "FNGD", "BULZ", "NVDL", "TSLL", "CONL", "MSTU", "MSTX",
]);

const pct = (value: number, digits = 1) => `${value.toFixed(digits)}%`;

/** Peak-to-now drop over the history, from cumulative return so deposits and withdrawals don't count as gains or losses. */
export const currentDrawdown = (history?: BrokerPortfolioHistory) => {
  if (!history) return undefined;
  const returns = history.profit_loss_pct.filter((value): value is number => typeof value === "number");
  if (returns.length < 2) return undefined;
  let peak = -Infinity;
  for (const value of returns) peak = Math.max(peak, 1 + value);
  const current = 1 + returns[returns.length - 1];
  if (peak <= 0) return undefined;
  return Math.max(0, (1 - current / peak) * 100);
};

export const evaluatePlan = ({
  plan,
  positions,
  tradingAccount,
  history,
  now = new Date(),
}: {
  plan: SavedPlan;
  positions: BrokerPosition[];
  tradingAccount: BrokerTradingAccount;
  history?: BrokerPortfolioHistory;
  now?: Date;
}): PlanEvaluation => {
  const { form } = plan;
  const checks: PlanCheck[] = [];
  const equity = Number(tradingAccount.equity) || 0;
  const cash = Number(tradingAccount.cash) || 0;

  // ---- Allocation drift ----
  const target = targetMix(form);
  let stockValue = 0;
  let bondValue = 0;
  for (const position of positions) {
    const value = Number(position.market_value) || 0;
    if (BOND_ETFS.has(position.symbol.toUpperCase())) bondValue += value;
    else stockValue += value;
  }
  const actual: Mix =
    equity > 0
      ? { equity: (stockValue / equity) * 100, bonds: (bondValue / equity) * 100, cash: (cash / equity) * 100 }
      : { equity: 0, bonds: 0, cash: 0 };
  const drifts = {
    equity: actual.equity - target.equity,
    bonds: actual.bonds - target.bonds,
    cash: actual.cash - target.cash,
  };
  const maxDrift = Math.max(...Object.values(drifts).map(Math.abs));
  const threshold =
    form.rebalanceMethod === "threshold" || form.rebalanceMethod === "both" ? num(form.driftThreshold) ?? 5 : 5;

  if (equity <= 0) {
    checks.push({
      id: "allocation",
      title: "Target mix",
      status: "info",
      summary: "Add money to the account to start tracking against your target mix.",
    });
  } else {
    const describe = (label: string, drift: number) =>
      `${label}: ${drift >= 0 ? "+" : "−"}${pct(Math.abs(drift))} vs. target`;
    checks.push({
      id: "allocation",
      title: "Target mix",
      status: maxDrift > threshold ? "warn" : "ok",
      summary:
        maxDrift > threshold
          ? `Drifted ${pct(maxDrift)} from target, past your ${pct(threshold, 0)} threshold.`
          : `Within ${pct(threshold, 0)} of target (largest gap ${pct(maxDrift)}).`,
      items: maxDrift > threshold
        ? [describe("Stocks", drifts.equity), describe("Bonds", drifts.bonds), describe("Cash", drifts.cash)]
        : undefined,
    });
  }

  // ---- Single-position limit, counting stock held outside this account ----
  const maxPosition = num(form.maxPositionPct) ?? 100;
  const outsideSymbol = form.hasOutsideConcentration ? form.outsideSymbol.trim().toUpperCase() : "";
  const outsideValue = form.hasOutsideConcentration ? num(form.outsideValue) ?? 0 : 0;
  const combinedTotal = equity + outsideValue;
  const oversized: string[] = [];
  const nearLimit: string[] = [];
  if (combinedTotal > 0) {
    const exposures = new Map<string, number>();
    for (const position of positions) {
      const symbol = position.symbol.toUpperCase();
      if (isDiversifiedFund(symbol)) continue;
      exposures.set(symbol, (exposures.get(symbol) ?? 0) + Math.abs(Number(position.market_value) || 0));
    }
    if (outsideSymbol) exposures.set(outsideSymbol, (exposures.get(outsideSymbol) ?? 0) + outsideValue);
    for (const [symbol, value] of exposures) {
      const share = (value / combinedTotal) * 100;
      const label = `${symbol}: ${pct(share)}${symbol === outsideSymbol ? " (including what you hold elsewhere)" : ""}`;
      if (share > maxPosition) oversized.push(label);
      else if (share > maxPosition * 0.8) nearLimit.push(label);
    }
  }
  checks.push({
    id: "position-size",
    title: `Largest position (limit ${pct(maxPosition, 0)})`,
    status: oversized.length ? "breach" : nearLimit.length ? "warn" : "ok",
    summary: oversized.length
      ? `${oversized.length} holding${oversized.length > 1 ? "s are" : " is"} over your limit.`
      : nearLimit.length
        ? `${nearLimit.length} holding${nearLimit.length > 1 ? "s are" : " is"} close to your limit.`
        : outsideSymbol
          ? `No holding is over your limit, counting ${outsideSymbol} held elsewhere.`
          : "No holding is over your limit.",
    items: oversized.length ? oversized : nearLimit.length ? nearLimit : undefined,
  });

  // ---- Exclusions ----
  const excludedTickers = new Set(parseTickers(form.excludedTickers));
  const types = new Set(form.excludedAssetTypes);
  const excludedHeld: string[] = [];
  for (const position of positions) {
    const symbol = position.symbol.toUpperCase();
    if (excludedTickers.has(symbol)) excludedHeld.push(`${symbol}: on your do-not-hold list`);
    else if (types.has("crypto") && position.asset_class === "crypto") excludedHeld.push(`${symbol}: crypto`);
    else if (types.has("options") && position.asset_class === "us_option") excludedHeld.push(`${symbol}: option`);
    else if (types.has("leveraged_etfs") && LEVERAGED_ETFS.has(symbol)) excludedHeld.push(`${symbol}: leveraged or inverse ETF`);
    else if (types.has("penny_stocks") && position.asset_class === "us_equity" && Number(position.current_price) < 5)
      excludedHeld.push(`${symbol}: trades under $5`);
  }
  if (excludedTickers.size || types.size)
    checks.push({
      id: "exclusions",
      title: "Excluded tickers & asset types",
      status: excludedHeld.length ? "breach" : "ok",
      summary: excludedHeld.length
        ? `You hold ${excludedHeld.length} position${excludedHeld.length > 1 ? "s" : ""} your plan excludes.`
        : "Nothing you hold is on your exclusion list.",
      items: excludedHeld.length ? excludedHeld : undefined,
    });

  const themes = [
    ...form.excludedSectors.map((value) => optionLabel(sectorOptions, value)),
    ...form.esgExclusions.map((value) => optionLabel(esgOptions, value)),
  ];
  if (themes.length)
    checks.push({
      id: "sectors",
      title: "Sector & ESG exclusions",
      status: "info",
      summary: "Not checked yet: this needs sector data for each holding. The manager will apply it to anything it proposes.",
      items: [themes.join(", ")],
    });

  // ---- Margin ----
  const borrowing = cash < 0;
  const multiplier = Number(tradingAccount.multiplier ?? 1);
  if (!form.allowMargin)
    checks.push({
      id: "margin",
      title: "No margin",
      status: borrowing ? "breach" : multiplier > 1 ? "info" : "ok",
      summary: borrowing
        ? `The account is borrowing ${formatUsd(Math.abs(cash))} on margin, which your plan doesn't allow.`
        : multiplier > 1
          ? `The account can use ${multiplier}× margin. It isn't borrowing, and the manager won't.`
          : "The account isn't borrowing.",
    });

  // ---- Loss limit ----
  const maxDrawdown = num(form.maxDrawdown);
  const drawdown = currentDrawdown(history);
  if (maxDrawdown !== undefined)
    checks.push({
      id: "drawdown",
      title: `Loss from peak (limit ${pct(maxDrawdown, 0)})`,
      status:
        drawdown === undefined ? "info" : drawdown >= maxDrawdown ? "breach" : drawdown >= maxDrawdown * 0.75 ? "warn" : "ok",
      summary:
        drawdown === undefined
          ? "Not enough history yet to measure."
          : drawdown >= maxDrawdown
            ? `Down ${pct(drawdown)} from its 12-month peak, past the point you asked us to step in.`
            : `Down ${pct(drawdown)} from its 12-month peak.`,
    });

  // ---- Cash for planned withdrawals ----
  const withdrawal = num(form.nearTermWithdrawalAmount);
  if ((form.nearTermWithdrawal === "yes" || form.nearTermWithdrawal === "maybe") && withdrawal)
    checks.push({
      id: "liquidity",
      title: "Cash for planned withdrawals",
      status: cash >= withdrawal ? "ok" : form.nearTermWithdrawal === "yes" ? "warn" : "info",
      summary:
        cash >= withdrawal
          ? `Cash of ${formatUsd(cash)} covers the ${formatUsd(withdrawal)} you may withdraw.`
          : `You may withdraw ${formatUsd(withdrawal)} in the next 1–3 years; cash is ${formatUsd(Math.max(cash, 0))}. Consider holding more in cash or short-term bonds.`,
    });

  // ---- Review due ----
  const nextReview = nextReviewDate(plan);
  if (nextReview)
    checks.push({
      id: "review",
      title: "Plan review",
      status: nextReview <= now ? "warn" : "ok",
      summary:
        nextReview <= now
          ? `Your review was due ${nextReview.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}.`
          : `Next review ${nextReview.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}.`,
    });

  const issues = checks.filter((check) => check.status === "warn" || check.status === "breach").length;
  return { checks, target, actual, maxDrift, issues };
};

/** Loads what the checks need and evaluates the plan against it. */
export const usePlanEvaluation = (accountId: string | undefined, plan: SavedPlan | undefined) => {
  const skip = !accountId || !plan;
  const positions = useGetPositionsQuery(accountId ?? "", { skip });
  const tradingAccount = useGetTradingAccountQuery(accountId ?? "", { skip });
  const history = useGetPortfolioHistoryQuery(
    { accountId: accountId ?? "", period: "1A", timeframe: "1D" },
    { skip },
  );

  const evaluation =
    plan && tradingAccount.data && positions.data
      ? evaluatePlan({ plan, positions: positions.data, tradingAccount: tradingAccount.data, history: history.data })
      : undefined;

  return {
    evaluation,
    isLoading: positions.isLoading || tradingAccount.isLoading,
    error: positions.error ?? tradingAccount.error,
  };
};

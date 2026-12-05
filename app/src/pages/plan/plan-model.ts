import type {
  BrokerAccount,
  BrokerInvestmentTimeHorizon,
  BrokerTradingAccount,
} from "../../redux/api/broker-api";
import { timeHorizonOptions } from "../onboarding/onboarding-model";
import type { Option } from "../onboarding/reference-data";

// ---------------------------------------------------------------------------
// The investment plan: what the account holder told us about the money in this
// account, the hard limits the manager must respect, and how much it may do on
// its own. Form values are strings/booleans so inputs stay controlled; numbers
// are parsed with `num` where they're used.
// ---------------------------------------------------------------------------

export type PlanPurpose = "retirement" | "home" | "wealth" | "income" | "preserve" | "education" | "learning";
export type WithdrawalStyle = "all_at_once" | "gradually" | "undecided";
export type GoalType = "target" | "open_ended";
export type ContributionFrequency = "none" | "weekly" | "biweekly" | "monthly" | "quarterly" | "annually" | "occasionally";
export type NearTermWithdrawal = "no" | "maybe" | "yes";
export type NetWorthShare = "under_5" | "5_to_25" | "25_to_50" | "50_to_75" | "over_75";
export type JobStability = "very_stable" | "stable" | "uncertain" | "not_working" | "retired";
export type EmergencyFund = "none" | "under_3_months" | "3_to_6_months" | "over_6_months";
export type DrawdownReaction = "sell_all" | "sell_some" | "hold" | "buy_more";
export type TaxAccountType = "taxable" | "traditional_ira" | "roth_ira";
export type TaxSensitivity = "low" | "medium" | "high";
export type PlanModel = "conservative" | "balanced" | "growth" | "aggressive" | "core_satellite" | "custom";
export type ManagementStyle = "buy_and_hold" | "mix" | "active";
export type RebalanceMethod = "schedule" | "threshold" | "both" | "never";
export type Cadence = "monthly" | "quarterly" | "semiannually" | "annually";
export type Autonomy = "inform" | "suggest" | "act";

export type PlanForm = {
  // 1. Purpose and time horizon
  purpose: PlanPurpose | "";
  timeHorizon: BrokerInvestmentTimeHorizon | "";
  withdrawalStyle: WithdrawalStyle | "";
  goalType: GoalType | "";
  targetAmount: string;
  targetDate: string;
  // 2. Money going in and out
  contributionFrequency: ContributionFrequency | "";
  contributionAmount: string;
  nearTermWithdrawal: NearTermWithdrawal | "";
  nearTermWithdrawalAmount: string;
  netWorthShare: NetWorthShare | "";
  // 3. Risk capacity and tolerance
  jobStability: JobStability | "";
  emergencyFund: EmergencyFund | "";
  hasOtherAssets: boolean;
  drawdownReaction: DrawdownReaction | "";
  maxDrawdown: string;
  // 4. Hard limits
  maxPositionPct: string;
  excludedAssetTypes: string[];
  excludedSectors: string[];
  esgExclusions: string[];
  excludedTickers: string;
  hasOutsideConcentration: boolean;
  outsideSymbol: string;
  outsideValue: string;
  accountType: TaxAccountType | "";
  taxSensitivity: TaxSensitivity | "";
  avoidShortTermGains: boolean;
  avoidWashSales: boolean;
  allowMargin: boolean;
  // 5. Strategy and style
  model: PlanModel | "";
  equityPct: string;
  bondPct: string;
  cashPct: string;
  satellitePct: string;
  managementStyle: ManagementStyle | "";
  rebalanceMethod: RebalanceMethod | "";
  rebalanceSchedule: Cadence | "";
  driftThreshold: string;
  // 6. Autonomy
  autonomy: Autonomy | "";
  acknowledgeAutomation: boolean;
  // 7. Review cadence
  reviewCadence: Cadence | "";
  reviewTriggers: string[];
};

export type PlanField = keyof PlanForm;
export type PlanErrors = Partial<Record<PlanField, string>>;
/** Why a field was prefilled, shown as a hint under it. */
export type PlanSources = Partial<Record<PlanField, string>>;

export type PlanStepProps = {
  form: PlanForm;
  errors: PlanErrors;
  sources: PlanSources;
  update: <K extends PlanField>(name: K, value: PlanForm[K]) => void;
};

export const createEmptyPlan = (): PlanForm => ({
  purpose: "",
  timeHorizon: "",
  withdrawalStyle: "",
  goalType: "",
  targetAmount: "",
  targetDate: "",
  contributionFrequency: "",
  contributionAmount: "",
  nearTermWithdrawal: "",
  nearTermWithdrawalAmount: "",
  netWorthShare: "",
  jobStability: "",
  emergencyFund: "",
  hasOtherAssets: false,
  drawdownReaction: "",
  maxDrawdown: "",
  maxPositionPct: "10",
  excludedAssetTypes: [],
  excludedSectors: [],
  esgExclusions: [],
  excludedTickers: "",
  hasOutsideConcentration: false,
  outsideSymbol: "",
  outsideValue: "",
  accountType: "",
  taxSensitivity: "",
  avoidShortTermGains: false,
  avoidWashSales: true,
  allowMargin: false,
  model: "",
  equityPct: "",
  bondPct: "",
  cashPct: "",
  satellitePct: "",
  managementStyle: "",
  rebalanceMethod: "threshold",
  rebalanceSchedule: "quarterly",
  driftThreshold: "5",
  autonomy: "",
  acknowledgeAutomation: false,
  reviewCadence: "quarterly",
  reviewTriggers: ["new_job", "marriage", "windfall"],
});

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export const purposeOptions: Option<PlanPurpose>[] = [
  { value: "retirement", label: "Retirement" },
  { value: "home", label: "A home down payment" },
  { value: "wealth", label: "Growing wealth in general" },
  { value: "income", label: "Income to live on" },
  { value: "preserve", label: "Keeping what I have safe" },
  { value: "education", label: "Education costs" },
  { value: "learning", label: "Learning or experimenting" },
];

export { timeHorizonOptions };

export const withdrawalStyleOptions: Option<WithdrawalStyle>[] = [
  { value: "all_at_once", label: "All at once" },
  { value: "gradually", label: "Gradually, over time" },
  { value: "undecided", label: "Not sure yet" },
];

export const goalTypeOptions: Option<GoalType>[] = [
  { value: "target", label: "Yes, I have a target" },
  { value: "open_ended", label: "No, it's open-ended" },
];

export const contributionFrequencyOptions: Option<ContributionFrequency>[] = [
  { value: "none", label: "I don't plan to add more" },
  { value: "weekly", label: "Weekly" },
  { value: "biweekly", label: "Every two weeks" },
  { value: "monthly", label: "Monthly" },
  { value: "quarterly", label: "Quarterly" },
  { value: "annually", label: "Once a year" },
  { value: "occasionally", label: "Now and then" },
];

export const nearTermWithdrawalOptions: Option<NearTermWithdrawal>[] = [
  { value: "no", label: "No" },
  { value: "maybe", label: "Possibly" },
  { value: "yes", label: "Yes" },
];

export const netWorthShareOptions: Option<NetWorthShare>[] = [
  { value: "under_5", label: "Under 5%" },
  { value: "5_to_25", label: "5–25%" },
  { value: "25_to_50", label: "25–50%" },
  { value: "50_to_75", label: "50–75%" },
  { value: "over_75", label: "Over 75%" },
];

export const jobStabilityOptions: Option<JobStability>[] = [
  { value: "very_stable", label: "Very stable" },
  { value: "stable", label: "Fairly stable" },
  { value: "uncertain", label: "Uncertain" },
  { value: "not_working", label: "Not working right now" },
  { value: "retired", label: "Retired" },
];

export const emergencyFundOptions: Option<EmergencyFund>[] = [
  { value: "none", label: "None" },
  { value: "under_3_months", label: "Under 3 months" },
  { value: "3_to_6_months", label: "3–6 months" },
  { value: "over_6_months", label: "More than 6 months" },
];

export const drawdownReactionOptions: Option<DrawdownReaction>[] = [
  { value: "sell_all", label: "Sell everything" },
  { value: "sell_some", label: "Sell some" },
  { value: "hold", label: "Hold and wait" },
  { value: "buy_more", label: "Buy more" },
];

export const assetTypeExclusionOptions: Option[] = [
  { value: "crypto", label: "Crypto" },
  { value: "options", label: "Options" },
  { value: "leveraged_etfs", label: "Leveraged & inverse ETFs" },
  { value: "penny_stocks", label: "Penny stocks (under $5)" },
];

export const sectorOptions: Option[] = [
  { value: "communication_services", label: "Communication services" },
  { value: "consumer_discretionary", label: "Consumer discretionary" },
  { value: "consumer_staples", label: "Consumer staples" },
  { value: "energy", label: "Energy" },
  { value: "financials", label: "Financials" },
  { value: "health_care", label: "Health care" },
  { value: "industrials", label: "Industrials" },
  { value: "information_technology", label: "Information technology" },
  { value: "materials", label: "Materials" },
  { value: "real_estate", label: "Real estate" },
  { value: "utilities", label: "Utilities" },
];

export const esgOptions: Option[] = [
  { value: "fossil_fuels", label: "Fossil fuels" },
  { value: "tobacco", label: "Tobacco" },
  { value: "weapons", label: "Weapons & firearms" },
  { value: "gambling", label: "Gambling" },
  { value: "alcohol", label: "Alcohol" },
  { value: "adult_entertainment", label: "Adult entertainment" },
];

export const accountTypeOptions: Option<TaxAccountType>[] = [
  { value: "taxable", label: "Taxable (individual)" },
  { value: "traditional_ira", label: "Traditional IRA" },
  { value: "roth_ira", label: "Roth IRA" },
];

export const taxSensitivityOptions: Option<TaxSensitivity>[] = [
  { value: "low", label: "Not much" },
  { value: "medium", label: "Somewhat" },
  { value: "high", label: "A lot" },
];

export const managementStyleOptions: Option<ManagementStyle>[] = [
  { value: "buy_and_hold", label: "Buy and hold" },
  { value: "mix", label: "A mix" },
  { value: "active", label: "Active trading" },
];

export const rebalanceMethodOptions: Option<RebalanceMethod>[] = [
  { value: "threshold", label: "When holdings drift too far" },
  { value: "schedule", label: "On a set schedule" },
  { value: "both", label: "Both" },
  { value: "never", label: "Never automatically" },
];

export const cadenceOptions: Option<Cadence>[] = [
  { value: "monthly", label: "Monthly" },
  { value: "quarterly", label: "Quarterly" },
  { value: "semiannually", label: "Every 6 months" },
  { value: "annually", label: "Once a year" },
];

export const reviewTriggerOptions: Option[] = [
  { value: "new_job", label: "New job or job loss" },
  { value: "marriage", label: "Marriage or divorce" },
  { value: "new_child", label: "A new child" },
  { value: "windfall", label: "A large windfall" },
  { value: "home_purchase", label: "Buying a home" },
  { value: "retirement", label: "Retiring" },
  { value: "large_expense", label: "A large expense" },
];

export type AutonomyLevel = { value: Autonomy; label: string; summary: string; detail: string };

export const autonomyLevels: AutonomyLevel[] = [
  {
    value: "inform",
    label: "Inform",
    summary: "Show drift and risk, take no action.",
    detail: "You'll see where the portfolio has drifted from the plan and which limits it's close to. Every trade stays your call.",
  },
  {
    value: "suggest",
    label: "Suggest",
    summary: "Propose trades and wait for your approval.",
    detail: "The manager drafts the trades needed to get back on plan. Nothing is placed until you approve it.",
  },
  {
    value: "act",
    label: "Act within limits",
    summary: "Rebalance automatically inside your guardrails, then report.",
    detail: "The manager places rebalancing trades on its own, never breaking the hard limits above, and tells you what it did.",
  },
];

/** Target mixes for each model, as equity / bonds / cash percentages. */
export const modelPresets: Record<Exclude<PlanModel, "custom">, { label: string; description: string; equity: number; bonds: number; cash: number; satellite?: number }> = {
  conservative: { label: "Conservative", description: "Mostly bonds and cash; smaller swings.", equity: 30, bonds: 55, cash: 15 },
  balanced: { label: "Balanced", description: "A classic middle-of-the-road mix.", equity: 60, bonds: 30, cash: 10 },
  growth: { label: "Growth", description: "Mostly stocks, for a long horizon.", equity: 80, bonds: 15, cash: 5 },
  aggressive: { label: "Aggressive", description: "Nearly all stocks. Expect deep drops.", equity: 95, bonds: 0, cash: 5 },
  core_satellite: { label: "Core + satellite", description: "Index core, plus a slice for your own picks.", equity: 70, bonds: 20, cash: 10, satellite: 20 },
};

export const modelOptions: Option<PlanModel>[] = [
  ...(Object.entries(modelPresets) as [Exclude<PlanModel, "custom">, (typeof modelPresets)["balanced"]][]).map(
    ([value, preset]) => ({ value, label: `${preset.label} ${preset.equity}/${preset.bonds}/${preset.cash}` }),
  ),
  { value: "custom", label: "Custom" },
];

/** Fields the model sets; changing the model overwrites them. */
export const applyModel = (model: PlanModel): Partial<PlanForm> => {
  if (model === "custom") return { model };
  const preset = modelPresets[model];
  return {
    model,
    equityPct: String(preset.equity),
    bondPct: String(preset.bonds),
    cashPct: String(preset.cash),
    satellitePct: preset.satellite !== undefined ? String(preset.satellite) : "",
  };
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Parses a user-entered number ("12,500", "$40", "10%"); undefined if blank or invalid. */
export const num = (value: string | undefined | null) => {
  if (value === undefined || value === null) return undefined;
  const cleaned = value.replace(/[$,%\s]/g, "");
  if (!cleaned) return undefined;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : undefined;
};

/** "aapl, msft  tsla" → ["AAPL", "MSFT", "TSLA"] */
export const parseTickers = (value: string) =>
  [...new Set(value.split(/[\s,;]+/).map((ticker) => ticker.trim().toUpperCase()).filter(Boolean))];

const TICKER = /^[A-Z][A-Z0-9.]{0,9}$/;

export const optionLabel = (options: Option[], value: string) =>
  options.find((option) => option.value === value)?.label ?? value;

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
export const formatUsd = (value: number) => usd.format(value);

const parseDate = (value: string) => {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? undefined : date;
};

const cadenceMonths: Record<Cadence, number> = { monthly: 1, quarterly: 3, semiannually: 6, annually: 12 };

export const addCadence = (from: Date, cadence: Cadence) => {
  const next = new Date(from);
  next.setMonth(next.getMonth() + cadenceMonths[cadence]);
  return next;
};

// ---------------------------------------------------------------------------
// Prefill from the Alpaca account the user opened during onboarding
// ---------------------------------------------------------------------------

const objectivePurpose: Record<string, PlanPurpose> = {
  growth: "wealth",
  balance_preserve_wealth_with_growth: "wealth",
  generate_income: "income",
  preserve_wealth: "preserve",
  market_speculation: "learning",
};

const riskModel: Record<string, Exclude<PlanModel, "custom" | "core_satellite">> = {
  conservative: "conservative",
  moderate: "balanced",
  significant_risk: "growth",
};

const riskDrawdown: Record<string, string> = {
  conservative: "10",
  moderate: "20",
  significant_risk: "35",
};

const shareBucket = (fraction: number): NetWorthShare =>
  fraction < 0.05 ? "under_5" : fraction < 0.25 ? "5_to_25" : fraction < 0.5 ? "25_to_50" : fraction < 0.75 ? "50_to_75" : "over_75";

const APPLICATION = "From your account application";

/**
 * Answers we can infer from the brokerage account. Each prefilled field gets a
 * source line so the user can see where it came from and change it.
 */
export const prefillFromAccount = (
  account: BrokerAccount,
  tradingAccount?: BrokerTradingAccount,
): { form: Partial<PlanForm>; sources: PlanSources } => {
  const form: Partial<PlanForm> = {};
  const sources: PlanSources = {};
  const set = <K extends PlanField>(name: K, value: PlanForm[K], source: string = APPLICATION) => {
    form[name] = value;
    sources[name] = source;
  };

  const objective = account.investment_objective ?? undefined;
  if (objective && objectivePurpose[objective])
    set("purpose", objectivePurpose[objective], `${APPLICATION}: objective "${objective.replace(/_/g, " ")}"`);

  const horizon = account.investment_time_horizon ?? undefined;
  if (horizon) set("timeHorizon", horizon);
  const shortHorizon = horizon === "less_than_1_year" || horizon === "1_to_2_years";

  switch (account.liquidity_needs) {
    case "very_important":
      set("nearTermWithdrawal", "yes", `${APPLICATION}: quick access is very important`);
      break;
    case "important":
    case "somewhat_important":
      set("nearTermWithdrawal", "maybe", `${APPLICATION}: quick access is ${account.liquidity_needs.replace(/_/g, " ")}`);
      break;
    case "does_not_matter":
      set("nearTermWithdrawal", shortHorizon ? "maybe" : "no", `${APPLICATION}: quick access doesn't matter`);
      break;
  }

  // Share of net worth: this account's equity against the reported total net worth range.
  const identity = account.identity;
  const equity = Number(tradingAccount?.equity ?? account.last_equity ?? 0);
  const totalMin = Number(identity?.total_net_worth_min ?? NaN);
  const totalMax = Number(identity?.total_net_worth_max ?? NaN);
  const totalMid = Number.isFinite(totalMax) ? (totalMin + totalMax) / 2 : totalMin;
  if (equity > 0 && Number.isFinite(totalMid) && totalMid > 0)
    set(
      "netWorthShare",
      shareBucket(equity / totalMid),
      `Estimated: ${formatUsd(equity)} in this account against the net worth range on your application`,
    );

  const liquidMin = Number(identity?.liquid_net_worth_min ?? NaN);
  if (Number.isFinite(liquidMin) && liquidMin > equity)
    set("hasOtherAssets", true, `${APPLICATION}: liquid net worth of at least ${formatUsd(liquidMin)}`);

  const employment = account.disclosures?.employment_status;
  if (employment === "retired") set("jobStability", "retired");
  else if (employment === "unemployed") set("jobStability", "not_working");

  const risk = account.risk_tolerance ?? undefined;
  if (risk && riskDrawdown[risk])
    set("maxDrawdown", riskDrawdown[risk], `Suggested for your "${risk.replace(/_/g, " ")}" risk tolerance`);

  // Model: risk tolerance, stepped down for short horizons or income/preservation goals.
  if (risk && riskModel[risk]) {
    let model = riskModel[risk];
    if (shortHorizon || objective === "preserve_wealth") model = "conservative";
    else if (objective === "generate_income" && model === "growth") model = "balanced";
    const preset = applyModel(model);
    const source = `Suggested from your risk tolerance${shortHorizon ? " and short time horizon" : ""}`;
    (Object.keys(preset) as PlanField[]).forEach((key) => {
      form[key] = preset[key] as never;
      sources[key] = source;
    });
  }

  const stocks = identity?.investment_experience_with_stocks;
  if (stocks === "none") set("managementStyle", "buy_and_hold", `${APPLICATION}: no prior stock experience`);

  // Asset types the account isn't enabled for.
  const enabled = account.enabled_assets ?? ["us_equity"];
  const notEnabled = [
    !enabled.includes("crypto") && "crypto",
    !enabled.includes("us_option") && "options",
  ].filter((value): value is string => Boolean(value));
  if (notEnabled.length) set("excludedAssetTypes", notEnabled, "Your account isn't enabled to trade these");

  // Tax treatment follows the account type.
  if (account.account_type === "ira") {
    const roth = account.account_sub_type === "roth";
    set("accountType", roth ? "roth_ira" : "traditional_ira", "From your account type");
    set("taxSensitivity", "low", "Gains inside an IRA aren't taxed when you trade");
  } else if (account.account_type === "trading" || !account.account_type) {
    set("accountType", "taxable", "From your account type");
  }

  // Margin: only if the account can use it at all.
  const multiplier = Number(
    account.trading_configurations?.max_margin_multiplier ?? tradingAccount?.multiplier ?? 1,
  );
  const signedMargin = account.agreements?.some((agreement) => agreement.agreement === "margin_agreement");
  set(
    "allowMargin",
    false,
    signedMargin && multiplier > 1
      ? `Your account allows ${multiplier}× margin; the manager won't use it unless you say yes`
      : "Your account isn't set up for margin",
  );

  return { form, sources };
};

/** Hints that aren't prefills: context from the account that's useful next to a question. */
export const accountHints = (account?: BrokerAccount) => {
  const employer = account?.disclosures?.employer_name?.trim();
  const firms = (account?.disclosures?.context ?? [])
    .filter((context) => context.context_type === "CONTROLLED_FIRM" && context.company_name)
    .map((context) => context.company_name as string);
  const names = [...new Set([employer, ...firms].filter(Boolean))] as string[];
  return {
    concentration: names.length
      ? `Your application lists ${names.join(" and ")}. If you hold ${names.length > 1 ? "their" : "its"} stock elsewhere, add it here.`
      : undefined,
    marginAvailable:
      Boolean(account?.agreements?.some((agreement) => agreement.agreement === "margin_agreement")) &&
      Number(account?.trading_configurations?.max_margin_multiplier ?? 1) > 1,
  };
};

// ---------------------------------------------------------------------------
// Steps and validation
// ---------------------------------------------------------------------------

export type PlanStepId = "purpose" | "cashflow" | "risk" | "limits" | "strategy" | "autonomy" | "review";

export type PlanStep = { id: PlanStepId; title: string; description: string };

export const planSteps: PlanStep[] = [
  { id: "purpose", title: "Purpose & time horizon", description: "What this money is for, and when you'll need it." },
  { id: "cashflow", title: "Money in & out", description: "What you'll add, what you might take out, and how much of your wealth this is." },
  { id: "risk", title: "Risk", description: "How big a loss you could survive financially, and how big a loss you could live with." },
  { id: "limits", title: "Hard limits", description: "Rules the manager will never break, whatever the market does." },
  { id: "strategy", title: "Strategy & style", description: "Your target mix, how hands-on you want to be, and when to rebalance." },
  { id: "autonomy", title: "How much the manager may do", description: "Choose how far the manager can go without asking you first." },
  { id: "review", title: "Review cadence", description: "When to revisit this plan." },
];

type Validator = (form: PlanForm, errors: PlanErrors) => void;

const required = (form: PlanForm, errors: PlanErrors, name: PlanField, message: string) => {
  const value = form[name];
  if (typeof value === "string" && !value.trim()) errors[name] = message;
};

const percentInRange = (
  form: PlanForm,
  errors: PlanErrors,
  name: PlanField,
  min: number,
  max: number,
  label: string,
) => {
  const value = num(form[name] as string);
  if (value === undefined) errors[name] = `${label} is required.`;
  else if (value < min || value > max) errors[name] = `Enter a number from ${min} to ${max}.`;
};

const today = () => {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return now;
};

const validators: Record<PlanStepId, Validator> = {
  purpose: (form, errors) => {
    required(form, errors, "purpose", "Tell us what this money is for.");
    required(form, errors, "timeHorizon", "Choose when you'll need it.");
    required(form, errors, "withdrawalStyle", "Choose how you'll take it out.");
    required(form, errors, "goalType", "Tell us whether there's a target.");
    if (form.goalType === "target") {
      const amount = num(form.targetAmount);
      const date = form.targetDate ? parseDate(form.targetDate) : undefined;
      if (form.targetAmount.trim() && (amount === undefined || amount <= 0))
        errors.targetAmount = "Enter an amount greater than zero.";
      if (form.targetDate && (!date || date <= today())) errors.targetDate = "Choose a date in the future.";
      if (!form.targetAmount.trim() && !form.targetDate)
        errors.targetAmount = "Enter a target amount, a date, or both.";
    }
  },
  cashflow: (form, errors) => {
    required(form, errors, "contributionFrequency", "Choose how often you'll add money.");
    if (form.contributionFrequency && form.contributionFrequency !== "none") {
      const amount = num(form.contributionAmount);
      if (amount === undefined || amount <= 0) errors.contributionAmount = "Enter roughly how much each time.";
    }
    required(form, errors, "nearTermWithdrawal", "Tell us whether you expect to withdraw.");
    if (form.nearTermWithdrawal === "yes" || form.nearTermWithdrawal === "maybe") {
      const amount = num(form.nearTermWithdrawalAmount);
      if (form.nearTermWithdrawalAmount.trim() && (amount === undefined || amount <= 0))
        errors.nearTermWithdrawalAmount = "Enter an amount greater than zero, or leave it blank.";
    }
    required(form, errors, "netWorthShare", "Choose roughly how much of your net worth this is.");
  },
  risk: (form, errors) => {
    required(form, errors, "jobStability", "Choose how stable your income is.");
    required(form, errors, "emergencyFund", "Tell us about your emergency fund.");
    required(form, errors, "drawdownReaction", "Choose what you'd do.");
    percentInRange(form, errors, "maxDrawdown", 1, 90, "The most you could stand to lose");
  },
  limits: (form, errors) => {
    percentInRange(form, errors, "maxPositionPct", 1, 100, "Largest single position");
    const bad = parseTickers(form.excludedTickers).filter((ticker) => !TICKER.test(ticker));
    if (bad.length) errors.excludedTickers = `These don't look like tickers: ${bad.join(", ")}.`;
    if (form.hasOutsideConcentration) {
      if (!TICKER.test(form.outsideSymbol.trim().toUpperCase())) errors.outsideSymbol = "Enter the stock's ticker.";
      const value = num(form.outsideValue);
      if (value === undefined || value <= 0) errors.outsideValue = "Enter roughly what it's worth.";
    }
    required(form, errors, "accountType", "Choose the account type.");
    required(form, errors, "taxSensitivity", "Tell us how much taxes matter.");
  },
  strategy: (form, errors) => {
    required(form, errors, "model", "Choose a starting model.");
    const parts = (["equityPct", "bondPct", "cashPct"] as const).map((name) => {
      percentInRange(form, errors, name, 0, 100, "This share");
      return num(form[name]) ?? 0;
    });
    const total = parts.reduce((sum, part) => sum + part, 0);
    if (!errors.equityPct && !errors.bondPct && !errors.cashPct && Math.abs(total - 100) > 0.01)
      errors.cashPct = `Stocks, bonds and cash must add up to 100% (now ${total}%).`;
    if (form.model === "core_satellite") {
      const satellite = num(form.satellitePct);
      if (satellite === undefined || satellite < 0 || satellite > 100)
        errors.satellitePct = "Enter a number from 0 to 100.";
      else if (satellite > (num(form.equityPct) ?? 0))
        errors.satellitePct = "Your own picks can't be more than the stock share.";
    }
    required(form, errors, "managementStyle", "Choose how hands-on you want to be.");
    required(form, errors, "rebalanceMethod", "Choose how to rebalance.");
    if (form.rebalanceMethod === "schedule" || form.rebalanceMethod === "both")
      required(form, errors, "rebalanceSchedule", "Choose a schedule.");
    if (form.rebalanceMethod === "threshold" || form.rebalanceMethod === "both")
      percentInRange(form, errors, "driftThreshold", 1, 50, "Drift threshold");
  },
  autonomy: (form, errors) => {
    required(form, errors, "autonomy", "Choose how much the manager may do.");
    if (form.autonomy === "act") {
      if (form.rebalanceMethod === "never")
        errors.autonomy = "Acting on its own needs a rebalancing rule. Pick a schedule or drift threshold under Strategy.";
      else if (!form.acknowledgeAutomation)
        errors.acknowledgeAutomation = "Confirm that the manager may place trades for you.";
    }
  },
  review: (form, errors) => {
    required(form, errors, "reviewCadence", "Choose how often to revisit the plan.");
  },
};

export const validatePlanStep = (stepId: PlanStepId, form: PlanForm): PlanErrors => {
  const errors: PlanErrors = {};
  validators[stepId](form, errors);
  return errors;
};

export const firstInvalidPlanStep = (form: PlanForm) =>
  planSteps.findIndex((step) => Object.keys(validatePlanStep(step.id, form)).length > 0);

// ---------------------------------------------------------------------------
// Saved plan
// ---------------------------------------------------------------------------

export type SavedPlan = {
  version: 1;
  form: PlanForm;
  sources: PlanSources;
  createdAt: string;
  updatedAt: string;
  /** When the plan was last confirmed; drives the next review date. */
  reviewedAt: string;
};

export const nextReviewDate = (plan: SavedPlan) =>
  plan.form.reviewCadence ? addCadence(new Date(plan.reviewedAt), plan.form.reviewCadence) : undefined;

export const targetMix = (form: PlanForm) => ({
  equity: num(form.equityPct) ?? 0,
  bonds: num(form.bondPct) ?? 0,
  cash: num(form.cashPct) ?? 0,
});

export const modelLabel = (form: PlanForm) => {
  const mix = targetMix(form);
  const name = form.model && form.model !== "custom" ? modelPresets[form.model].label : "Custom";
  return `${name} ${mix.equity}/${mix.bonds}/${mix.cash}`;
};

export const autonomyLabel = (value: Autonomy | "") =>
  autonomyLevels.find((level) => level.value === value)?.label ?? "—";

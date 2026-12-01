import { createApi } from "@reduxjs/toolkit/query/react";
import baseService from "./base-service";

export type BrokerAccountStatus =
  | "INACTIVE"
  | "PAPER_ONLY"
  | "ONBOARDING"
  | "SUBMITTED"
  | "SUBMISSION_FAILED"
  | "ACTION_REQUIRED"
  | "ACCOUNT_UPDATED"
  | "APPROVAL_PENDING"
  | "APPROVED"
  | "REJECTED"
  | "ACTIVE"
  | "ACCOUNT_CLOSED";

/** GET /v1/accounts/{account_id} (AccountExtended). Nested objects are declared below. */
export interface BrokerAccount {
  id: string;
  account_number?: string | null;
  account_name?: string;
  account_type?: "trading" | "custodial" | "donor_advised" | "ira" | "trust" | "joint" | (string & {});
  account_sub_type?: "traditional" | "roth" | null;
  status?: BrokerAccountStatus;
  crypto_status?: BrokerAccountStatus | null;
  currency?: string;
  last_equity?: string;
  created_at?: string;
  enabled_assets?: ("us_equity" | "us_option" | "crypto")[];
  allow_instant_ach?: boolean;
  instant_ach_blocked?: boolean;
  drip?: { equities_dividend_reinvestments?: boolean } | null;
  cash_interest?: { USD?: { apr_tier_name?: string; status?: string } } | null;
  investment_objective?: BrokerInvestmentObjective | null;
  investment_time_horizon?: BrokerInvestmentTimeHorizon | null;
  liquidity_needs?: BrokerLiquidityNeeds | null;
  risk_tolerance?: BrokerRiskTolerance | null;
  trading_configurations?: BrokerAccountConfigurations | null;
  kyc_results?: {
    summary?: "pass" | "fail";
    additional_information?: string;
    accept?: Record<string, unknown>;
    indeterminate?: Record<string, unknown>;
    reject?: Record<string, unknown>;
  } | null;
  contact?: BrokerContact;
  identity?: Partial<BrokerIdentity> & { tax_id?: string };
  disclosures?: BrokerDisclosures;
  agreements?: (BrokerAgreement & { revision?: string })[];
  documents?: { id: string; document_type: string; document_sub_type?: string; mime_type?: string; created_at: string }[];
  trusted_contact?: BrokerTrustedContact & {
    street_address?: string[];
    city?: string;
    state?: string;
    postal_code?: string;
    country?: string;
  };
}

/** PATCH /v1/trading/accounts/{account_id}/account/configurations */
export interface BrokerAccountConfigurations {
  disable_overnight_trading?: boolean;
  fractional_trading?: boolean;
  /** "1", "2" or "4" */
  max_margin_multiplier?: string;
  /** 0 disabled, 1 covered, 2 long, 3 spreads */
  max_options_trading_level?: 0 | 1 | 2 | 3;
  no_shorting?: boolean;
  ptp_no_exception_entry?: boolean;
  suspend_trade?: boolean;
  trade_confirm_email?: "all" | "none";
}

// ---- Alpaca Broker API: POST /v1/accounts (AccountCreationRequest) ----
// https://docs.alpaca.markets/us/reference/createaccount

export type BrokerAgreementType =
  | "customer_agreement"
  | "account_agreement"
  | "margin_agreement"
  | "crypto_agreement"
  | "options_agreement"
  | "trusted_contact_consent";

export type BrokerFundingSource =
  | "employment_income"
  | "investments"
  | "inheritance"
  | "business_income"
  | "savings"
  | "family";

/** The generic and US subset of Alpaca's TaxIdType enum the form offers. */
export type BrokerTaxIdType =
  | "USA_SSN"
  | "USA_ITIN"
  | "NATIONAL_ID"
  | "PASSPORT"
  | "PERMANENT_RESIDENT"
  | "DRIVER_LICENSE"
  | "OTHER_GOV_ID"
  | "NOT_SPECIFIED";

export type BrokerMaritalStatus = "SINGLE" | "MARRIED" | "DIVORCED" | "WIDOWED";
export type BrokerInvestmentExperience = "none" | "1_to_5_years" | "over_5_years";
export type BrokerEmploymentStatus = "unemployed" | "employed" | "student" | "retired";
export type BrokerEmploymentSector =
  | "agriculture"
  | "business_management"
  | "computers_and_it"
  | "construction"
  | "education"
  | "finance"
  | "government"
  | "healthcare"
  | "hospitality"
  | "manufacturing"
  | "marketing"
  | "media"
  | "other"
  | "science"
  | "self_employed"
  | "transportation"
  | "not_employed";
export type BrokerInvestmentObjective =
  | "generate_income"
  | "preserve_wealth"
  | "market_speculation"
  | "growth"
  | "balance_preserve_wealth_with_growth";
export type BrokerInvestmentTimeHorizon =
  | "less_than_1_year"
  | "1_to_2_years"
  | "3_to_5_years"
  | "6_to_10_years"
  | "more_than_10_years";
export type BrokerLiquidityNeeds =
  | "very_important"
  | "important"
  | "somewhat_important"
  | "does_not_matter";
export type BrokerRiskTolerance = "conservative" | "moderate" | "significant_risk";

export interface BrokerContact {
  email_address: string;
  /** Include the country code, e.g. +15556667788. */
  phone_number?: string;
  /** Up to 3 lines. */
  street_address: string[];
  unit?: string;
  city: string;
  /** Required when country or country_of_tax_residence is USA. */
  state?: string;
  postal_code?: string;
  /** ISO 3166-1 alpha-3. */
  country?: string;
}

export interface BrokerIdentity {
  given_name: string;
  middle_name?: string;
  family_name: string;
  /** YYYY-MM-DD */
  date_of_birth: string;
  tax_id?: string;
  tax_id_type?: BrokerTaxIdType;
  country_of_citizenship?: string;
  country_of_birth?: string;
  country_of_tax_residence: string;
  funding_source: BrokerFundingSource[];
  annual_income_min?: string;
  annual_income_max?: string;
  liquid_net_worth_min?: string;
  liquid_net_worth_max?: string;
  total_net_worth_min?: string;
  total_net_worth_max?: string;
  marital_status?: BrokerMaritalStatus;
  number_of_dependents?: number;
  permanent_resident?: boolean;
  visa_type?: string;
  visa_expiration_date?: string;
  date_of_departure_from_usa?: string;
  investment_experience_with_stocks?: BrokerInvestmentExperience;
  investment_experience_with_options?: BrokerInvestmentExperience;
}

export interface BrokerDisclosureContext {
  context_type: "CONTROLLED_FIRM" | "AFFILIATE_FIRM" | "IMMEDIATE_FAMILY_EXPOSED";
  company_name?: string;
  company_street_address?: string;
  company_city?: string;
  company_state?: string;
  company_country?: string;
  company_compliance_email?: string;
  given_name?: string;
  family_name?: string;
}

export interface BrokerDisclosures {
  is_control_person: boolean;
  is_affiliated_exchange_or_finra: boolean;
  is_politically_exposed: boolean;
  immediate_family_exposed: boolean;
  context?: BrokerDisclosureContext[] | null;
  employment_status?: BrokerEmploymentStatus;
  employment_sector?: BrokerEmploymentSector;
  employer_name?: string;
  employer_address?: string;
  employment_position?: string;
}

export interface BrokerAgreement {
  agreement: BrokerAgreementType;
  /** RFC 3339 */
  signed_at: string;
  /** IPv4 address of the signer. Required by Alpaca. */
  ip_address: string;
}

export interface BrokerTrustedContact {
  given_name: string;
  family_name: string;
  email_address?: string;
  phone_number?: string;
}

/** Mirrors the Alpaca Broker API `POST /v1/accounts` body for an individual trading account. */
export interface CreateBrokerAccount {
  account_type: "trading";
  contact: BrokerContact;
  identity: BrokerIdentity;
  disclosures: BrokerDisclosures;
  agreements: BrokerAgreement[];
  trusted_contact?: BrokerTrustedContact;
  enabled_assets?: ("us_equity" | "us_option" | "crypto")[];
  investment_objective?: BrokerInvestmentObjective;
  investment_time_horizon?: BrokerInvestmentTimeHorizon;
  liquidity_needs?: BrokerLiquidityNeeds;
  risk_tolerance?: BrokerRiskTolerance;
}

/** GET /v1/trading/accounts/{account_id}/account (TradeAccount). Money values are decimal strings. */
export interface BrokerTradingAccount {
  id: string;
  account_number?: string | null;
  status?: BrokerAccountStatus;
  crypto_status?: BrokerAccountStatus | null;
  currency?: string;
  created_at?: string;
  balance_asof?: string;
  // Cash & buying power
  cash: string;
  cash_transferable?: string;
  cash_withdrawable?: string;
  buying_power?: string;
  effective_buying_power?: string;
  regt_buying_power?: string;
  options_buying_power?: string;
  non_marginable_buying_power?: string;
  multiplier?: string;
  sma?: string;
  // Equity & positions
  equity: string;
  last_equity?: string;
  long_market_value?: string;
  short_market_value?: string;
  position_market_value?: string;
  // Margin
  initial_margin?: string;
  maintenance_margin?: string;
  last_maintenance_margin?: string;
  // Fees & pending
  accrued_fees?: string;
  pending_reg_taf_fees?: string;
  pending_transfer_in?: string;
  pending_transfer_out?: string;
  // Previous close
  last_cash?: string;
  last_buying_power?: string;
  last_long_market_value?: string;
  last_short_market_value?: string;
  // Restrictions
  account_blocked?: boolean;
  trading_blocked?: boolean;
  transfers_blocked?: boolean;
  trade_suspended_by_user?: boolean;
  shorting_enabled?: boolean;
  // Options
  options_approved_level?: number;
  options_trading_level?: number;
  admin_configurations?: Record<string, unknown>;
  user_configurations?: BrokerAccountConfigurations | null;
}

export interface BrokerAsset {
  id: string;
  class: string;
  exchange: string;
  symbol: string;
  name: string;
  status: string;
  tradable: boolean;
  fractionable: boolean;
  marginable: boolean;
  shortable: boolean;
  easy_to_borrow?: boolean;
  /** e.g. "ptp_no_exception", "ipo", "has_options" */
  attributes?: string[];
}

export interface BrokerPosition {
  symbol: string;
  asset_id: string;
  exchange: string;
  asset_class: string;
  avg_entry_price: string;
  qty: string;
  qty_available: string;
  side: string;
  market_value: string;
  cost_basis: string;
  unrealized_pl: string;
  unrealized_plpc: string;
  unrealized_intraday_pl: string;
  unrealized_intraday_plpc: string;
  current_price: string;
  lastday_price: string;
  change_today: string;
}

export type BrokerOrderStatus =
  | "new"
  | "partially_filled"
  | "filled"
  | "done_for_day"
  | "canceled"
  | "expired"
  | "replaced"
  | "pending_cancel"
  | "pending_replace"
  | "accepted"
  | "pending_new"
  | "accepted_for_bidding"
  | "stopped"
  | "rejected"
  | "suspended"
  | "calculated";

export interface BrokerOrder {
  id: string;
  client_order_id?: string;
  symbol: string;
  asset_id?: string;
  asset_class?: string;
  qty?: string | null;
  notional?: string | null;
  filled_qty?: string;
  filled_avg_price?: string | null;
  side: string;
  type?: string;
  order_type?: string;
  order_class?: string;
  time_in_force?: string;
  limit_price?: string | null;
  stop_price?: string | null;
  trail_price?: string | null;
  trail_percent?: string | null;
  extended_hours?: boolean;
  status?: BrokerOrderStatus | (string & {});
  position_intent?: string;
  commission?: string;
  legs?: BrokerOrder[] | null;
  replaces?: string | null;
  replaced_by?: string | null;
  created_at?: string;
  updated_at?: string;
  submitted_at?: string;
  filled_at?: string | null;
  canceled_at?: string | null;
  expired_at?: string | null;
  failed_at?: string | null;
  replaced_at?: string | null;
}

export interface BrokerOrdersQuery {
  accountId: string;
  status?: "open" | "closed" | "all";
  limit?: number;
  /** Comma-separated symbols. */
  symbols?: string;
  after?: string;
  until?: string;
  direction?: "asc" | "desc";
}

/** PATCH /v1/trading/accounts/{account_id}/orders/{order_id} */
export interface ReplaceBrokerOrder {
  qty?: string;
  limit_price?: string;
  stop_price?: string;
  trail?: string;
  time_in_force?: string;
}

/** 207 item from DELETE /v1/trading/accounts/{account_id}/positions */
export interface BrokerClosePositionResult {
  symbol: string;
  status: number;
  body?: BrokerOrder | { code?: number; message?: string };
}

export interface BrokerTradeActivity {
  id: string;
  account_id: string;
  activity_type: "FILL";
  order_id: string;
  symbol: string;
  side: "buy" | "sell" | "sell_short";
  qty: string;
  price: string;
  cum_qty: string;
  leaves_qty: string;
  order_status?: string;
  type: "fill" | "partial_fill";
  transaction_time: string;
}

export interface BrokerNonTradeActivity {
  id: string;
  account_id: string;
  activity_type: string;
  activity_sub_type?: string;
  created_at?: string;
  date?: string;
  net_amount?: string;
  per_share_amount?: string | null;
  qty?: string | null;
  symbol?: string | null;
  description?: string;
  currency?: string;
  status?: "executed" | "correct" | "canceled";
}

export type BrokerActivity = BrokerTradeActivity | BrokerNonTradeActivity;

export interface BrokerActivitiesQuery {
  accountId: string;
  category?: "trade_activity" | "non_trade_activity";
  /** Comma-separated activity types, e.g. "FILL,DIV,CSD". */
  activityTypes?: string;
  date?: string;
  after?: string;
  until?: string;
  direction?: "asc" | "desc";
  pageSize?: number;
  /** The `id` of the last activity from the previous page. */
  pageToken?: string;
}

export type BrokerDocumentType =
  | "account_application"
  | "account_statement"
  | "crypto_account_statement"
  | "options_application"
  | "tax_statement"
  | "trade_confirmation"
  | "trade_confirmation_json";

export interface BrokerAccountDocument {
  id: string;
  type: BrokerDocumentType | (string & {});
  sub_type?: string;
  name?: string;
  date: string;
}

export interface BrokerDocumentsQuery {
  accountId: string;
  type?: BrokerDocumentType;
  start?: string;
  end?: string;
}

export interface BrokerWatchlistSummary {
  id: string;
  account_id: string;
  name: string;
}

export interface BrokerWatchlist extends BrokerWatchlistSummary {
  assets: BrokerAsset[];
}

export type BrokerMarketPhase = "closed" | "pre" | "core" | "lunch" | "post";

/** One entry of GET /v2/clock (Broker API multi-market clock). */
export interface BrokerMarketClock {
  market?: {
    acronym: string;
    name: string;
    timezone: string;
    mic?: string;
    bic?: string;
  };
  timestamp?: string;
  is_market_day: boolean;
  next_market_open?: string;
  next_market_close?: string;
  phase: BrokerMarketPhase | (string & {});
  /** When the current phase ends. */
  phase_until: string;
}

export interface BrokerMarketClockResponse {
  clocks: BrokerMarketClock[];
}

export interface BrokerPortfolioHistory {
  timestamp: number[];
  equity: Array<number | null>;
  profit_loss: Array<number | null>;
  profit_loss_pct: Array<number | null>;
  base_value: number | null;
  base_value_asof?: string;
  timeframe: string;
  cashflow?: Record<string, number[]>;
}

export interface BrokerPortfolioHistoryQuery {
  accountId: string;
  /** e.g. 1D, 7D, 1M, 3M, 1A */
  period?: string;
  timeframe?: "1Min" | "5Min" | "15Min" | "1H" | "1D";
  intraday_reporting?: "market_hours" | "extended_hours" | "continuous";
  pnl_reset?: "no_reset" | "per_day";
  start?: string;
  end?: string;
}

export interface CreateBrokerOrder {
  symbol: string;
  qty: string;
  side: "buy" | "sell";
  type: "market" | "limit";
  time_in_force: "day";
  limit_price?: string;
}

export interface CreateBrokerWatchlist {
  name: string;
  symbols: string[];
}

// ---- Funding: Alpaca Broker API ACH relationships and transfers ----

export type BrokerAchRelationshipStatus =
  | "QUEUED"
  | "APPROVED"
  | "PENDING"
  | "CANCEL_REQUESTED"
  | "CANCELED";

export type BrokerBankAccountType = "CHECKING" | "SAVINGS";

export interface BrokerAchRelationship {
  id: string;
  account_id: string;
  status: BrokerAchRelationshipStatus;
  account_owner_name: string;
  bank_account_type: BrokerBankAccountType;
  bank_account_number: string;
  bank_routing_number: string;
  nickname?: string | null;
  created_at: string;
}

/** POST /v1/accounts/{account_id}/ach_relationships */
export interface CreateBrokerAchRelationship {
  account_owner_name: string;
  bank_account_type: BrokerBankAccountType;
  bank_account_number: string;
  bank_routing_number: string;
  nickname?: string;
}

export type BrokerTransferStatus =
  | "QUEUED"
  | "APPROVAL_PENDING"
  | "PENDING"
  | "SENT_TO_CLEARING"
  | "REJECTED"
  | "CANCELED"
  | "APPROVED"
  | "COMPLETE"
  | "RETURNED";

export interface BrokerTransfer {
  id: string;
  account_id: string;
  relationship_id?: string | null;
  type: "ach" | "wire";
  status: BrokerTransferStatus;
  reason?: string | null;
  amount: string;
  direction: "INCOMING" | "OUTGOING";
  created_at: string;
  updated_at?: string;
  expires_at?: string | null;
}

/** POST /v1/accounts/{account_id}/transfers */
export interface CreateBrokerTransfer {
  transfer_type: "ach";
  relationship_id: string;
  /** Decimal string, e.g. "500.00". */
  amount: string;
  direction: "INCOMING" | "OUTGOING";
}

const accountPath = (accountId: string) =>
  `/broker/api/v1/accounts/${encodeURIComponent(accountId)}`;

const tradingPath = (accountId: string) =>
  `/broker/api/v1/trading/accounts/${encodeURIComponent(accountId)}`;

/** Drops undefined/empty values so they aren't sent as query params. */
const definedParams = (params: Record<string, string | number | boolean | undefined>) =>
  Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== ""),
  ) as Record<string, string | number | boolean>;

const emptyResponse = async (response: Response) => {
  await response.text();
  return null;
};

/**
 * The document download endpoint redirects to a pre-signed PDF URL. Depending
 * on how the API relays it, the response is the PDF itself or JSON with a URL;
 * either way this returns a URL the browser can open.
 */
const documentUrlResponse = async (response: Response): Promise<string> => {
  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    const body: unknown = await response.json();
    if (body && typeof body === "object") {
      const url = (body as Record<string, unknown>).url ?? (body as Record<string, unknown>).downloadUrl;
      if (typeof url === "string") return url;
    }
    throw new Error("The document response did not include a download URL.");
  }
  return URL.createObjectURL(await response.blob());
};

export const brokerApi = createApi({
  reducerPath: "brokerApi",
  baseQuery: baseService,
  tagTypes: [
    "Account",
    "Asset",
    "Position",
    "PortfolioHistory",
    "Order",
    "Watchlist",
    "BankAccount",
    "Transfer",
    "Activity",
    "Document",
  ],
  endpoints: (builder) => ({
    getAchRelationships: builder.query<BrokerAchRelationship[], string>({
      query: (accountId) => `${accountPath(accountId)}/ach_relationships`,
      providesTags: ["BankAccount"],
    }),
    createAchRelationship: builder.mutation<
      BrokerAchRelationship,
      { accountId: string; relationship: CreateBrokerAchRelationship }
    >({
      query: ({ accountId, relationship }) => ({
        url: `${accountPath(accountId)}/ach_relationships`,
        method: "POST",
        body: relationship,
      }),
      invalidatesTags: ["BankAccount"],
    }),
    deleteAchRelationship: builder.mutation<
      null,
      { accountId: string; relationshipId: string }
    >({
      query: ({ accountId, relationshipId }) => ({
        url: `${accountPath(accountId)}/ach_relationships/${encodeURIComponent(relationshipId)}`,
        method: "DELETE",
        responseHandler: async (response) => {
          await response.text();
          return null;
        },
      }),
      invalidatesTags: ["BankAccount"],
    }),
    getTransfers: builder.query<
      BrokerTransfer[],
      { accountId: string; direction?: "INCOMING" | "OUTGOING"; limit?: number; offset?: number }
    >({
      query: ({ accountId, ...params }) => ({
        url: `${accountPath(accountId)}/transfers`,
        params: definedParams(params),
      }),
      providesTags: ["Transfer"],
    }),
    createTransfer: builder.mutation<
      BrokerTransfer,
      { accountId: string; transfer: CreateBrokerTransfer }
    >({
      query: ({ accountId, transfer }) => ({
        url: `${accountPath(accountId)}/transfers`,
        method: "POST",
        body: transfer,
      }),
      invalidatesTags: (_result, _error, { accountId }) => [
        "Transfer",
        "Account",
        { type: "PortfolioHistory", id: accountId },
      ],
    }),
    cancelTransfer: builder.mutation<
      null,
      { accountId: string; transferId: string }
    >({
      query: ({ accountId, transferId }) => ({
        url: `${accountPath(accountId)}/transfers/${encodeURIComponent(transferId)}`,
        method: "DELETE",
        responseHandler: async (response) => {
          await response.text();
          return null;
        },
      }),
      invalidatesTags: ["Transfer"],
    }),
    getAccounts: builder.query<BrokerAccount, string>({
      query: (accountId) =>
        `/broker/api/v1/accounts/${encodeURIComponent(accountId)}`,
      providesTags: ["Account"],
    }),
    createAccount: builder.mutation<BrokerAccount, CreateBrokerAccount>({
      query: (account) => ({
        url: "/broker/api/v1/accounts",
        method: "POST",
        body: account,
      }),
      invalidatesTags: ["Account"],
    }),
    getTradingAccount: builder.query<BrokerTradingAccount, string>({
      query: (accountId) =>
        `/broker/api/v1/trading/accounts/${encodeURIComponent(accountId)}/account`,
      providesTags: ["Account"],
    }),
    updateAccountConfigurations: builder.mutation<
      BrokerAccountConfigurations,
      { accountId: string; configurations: BrokerAccountConfigurations }
    >({
      query: ({ accountId, configurations }) => ({
        url: `${tradingPath(accountId)}/account/configurations`,
        method: "PATCH",
        body: configurations,
      }),
      invalidatesTags: ["Account"],
    }),
    getActivities: builder.query<BrokerActivity[], BrokerActivitiesQuery>({
      // Alpaca scopes activities with an account_id query parameter rather than a path segment.
      query: ({ accountId, category, activityTypes, date, after, until, direction, pageSize, pageToken }) => ({
        url: "/broker/api/v1/accounts/activities",
        params: definedParams({
          account_id: accountId,
          category,
          activity_types: activityTypes,
          date,
          after,
          until,
          direction,
          page_size: pageSize,
          page_token: pageToken,
        }),
      }),
      providesTags: ["Activity"],
    }),
    getDocuments: builder.query<BrokerAccountDocument[], BrokerDocumentsQuery>({
      query: ({ accountId, ...params }) => ({
        url: `${accountPath(accountId)}/documents`,
        params: definedParams(params),
      }),
      providesTags: ["Document"],
    }),
    getDocumentUrl: builder.mutation<string, { accountId: string; documentId: string }>({
      query: ({ accountId, documentId }) => ({
        url: `${accountPath(accountId)}/documents/${encodeURIComponent(documentId)}/download`,
        responseHandler: documentUrlResponse,
      }),
    }),
    getAssets: builder.query<BrokerAsset[], void>({
      query: () => ({
        url: "/broker/api/v1/assets",
        params: { status: "active", asset_class: "us_equity" },
      }),
      providesTags: ["Asset"],
    }),
    getAsset: builder.query<BrokerAsset, string>({
      query: (symbol) => `/broker/api/v1/assets/${encodeURIComponent(symbol)}`,
      providesTags: (_result, _error, symbol) => [{ type: "Asset", id: symbol }],
    }),
    getMarketClock: builder.query<BrokerMarketClockResponse, void>({
      // Ask for the US equities market; the client still picks the NYSE entry
      // in case the API returns other markets too.
      query: () => ({ url: "/broker/api/v2/clock", params: { markets: "NYSE" } }),
    }),
    getPositions: builder.query<BrokerPosition[], string>({
      query: (accountId) =>
        `/broker/api/v1/trading/accounts/${encodeURIComponent(accountId)}/positions`,
      providesTags: ["Position"],
    }),
    getPosition: builder.query<BrokerPosition, { accountId: string; symbol: string }>({
      query: ({ accountId, symbol }) =>
        `${tradingPath(accountId)}/positions/${encodeURIComponent(symbol)}`,
      providesTags: (_result, _error, { symbol }) => [{ type: "Position", id: symbol }],
    }),
    /** Sell (or cover) a position: pass either qty or percentage (0-100), not both. */
    closePosition: builder.mutation<
      BrokerOrder,
      { accountId: string; symbol: string; qty?: string; percentage?: string }
    >({
      query: ({ accountId, symbol, qty, percentage }) => ({
        url: `${tradingPath(accountId)}/positions/${encodeURIComponent(symbol)}`,
        method: "DELETE",
        params: definedParams({ qty, percentage }),
      }),
      invalidatesTags: (_result, _error, { accountId }) => [
        "Position",
        "Order",
        "Account",
        "Activity",
        { type: "PortfolioHistory", id: accountId },
      ],
    }),
    closeAllPositions: builder.mutation<
      BrokerClosePositionResult[],
      { accountId: string; cancelOrders?: boolean }
    >({
      query: ({ accountId, cancelOrders }) => ({
        url: `${tradingPath(accountId)}/positions`,
        method: "DELETE",
        params: definedParams({ cancel_orders: cancelOrders }),
      }),
      invalidatesTags: (_result, _error, { accountId }) => [
        "Position",
        "Order",
        "Account",
        "Activity",
        { type: "PortfolioHistory", id: accountId },
      ],
    }),
    getPortfolioHistory: builder.query<BrokerPortfolioHistory, BrokerPortfolioHistoryQuery>({
      query: ({ accountId, ...params }) => ({
        url: `${tradingPath(accountId)}/account/portfolio/history`,
        params: definedParams(params),
      }),
      providesTags: (_result, _error, { accountId }) => [
        { type: "PortfolioHistory", id: accountId },
      ],
    }),
    getOrders: builder.query<BrokerOrder[], BrokerOrdersQuery>({
      query: ({ accountId, status = "all", limit = 100, symbols, after, until, direction }) => ({
        url: `${tradingPath(accountId)}/orders`,
        params: definedParams({ status, limit, symbols, after, until, direction }),
      }),
      providesTags: ["Order"],
    }),
    getOrder: builder.query<BrokerOrder, { accountId: string; orderId: string }>({
      query: ({ accountId, orderId }) =>
        `${tradingPath(accountId)}/orders/${encodeURIComponent(orderId)}`,
      providesTags: (_result, _error, { orderId }) => [{ type: "Order", id: orderId }],
    }),
    cancelOrder: builder.mutation<null, { accountId: string; orderId: string }>({
      query: ({ accountId, orderId }) => ({
        url: `${tradingPath(accountId)}/orders/${encodeURIComponent(orderId)}`,
        method: "DELETE",
        responseHandler: emptyResponse,
      }),
      invalidatesTags: ["Order", "Account"],
    }),
    cancelAllOrders: builder.mutation<unknown, { accountId: string }>({
      query: ({ accountId }) => ({
        url: `${tradingPath(accountId)}/orders`,
        method: "DELETE",
      }),
      invalidatesTags: ["Order", "Account"],
    }),
    /** Returns the new order (a replace creates a new order id). */
    replaceOrder: builder.mutation<
      BrokerOrder,
      { accountId: string; orderId: string; changes: ReplaceBrokerOrder }
    >({
      query: ({ accountId, orderId, changes }) => ({
        url: `${tradingPath(accountId)}/orders/${encodeURIComponent(orderId)}`,
        method: "PATCH",
        body: changes,
      }),
      invalidatesTags: ["Order", "Account"],
    }),
    createOrder: builder.mutation<
      BrokerOrder,
      { accountId: string; order: CreateBrokerOrder }
    >({
      query: ({ accountId, order }) => ({
        url: `/broker/api/v1/trading/accounts/${encodeURIComponent(accountId)}/orders`,
        method: "POST",
        body: order,
      }),
      invalidatesTags: (_result, _error, { accountId }) => [
        "Order",
        "Position",
        "Account",
        "Activity",
        { type: "PortfolioHistory", id: accountId },
      ],
    }),
    getWatchlists: builder.query<BrokerWatchlistSummary[], string>({
      query: (accountId) =>
        `/broker/api/v1/trading/accounts/${encodeURIComponent(accountId)}/watchlists`,
      providesTags: ["Watchlist"],
    }),
    getWatchlist: builder.query<
      BrokerWatchlist,
      { accountId: string; watchlistId: string }
    >({
      query: ({ accountId, watchlistId }) =>
        `/broker/api/v1/trading/accounts/${encodeURIComponent(accountId)}/watchlists/${encodeURIComponent(watchlistId)}`,
      providesTags: ["Watchlist"],
    }),
    createWatchlist: builder.mutation<
      BrokerWatchlist,
      { accountId: string; watchlist: CreateBrokerWatchlist }
    >({
      query: ({ accountId, watchlist }) => ({
        url: `/broker/api/v1/trading/accounts/${encodeURIComponent(accountId)}/watchlists`,
        method: "POST",
        body: watchlist,
      }),
      invalidatesTags: ["Watchlist"],
    }),
    addWatchlistAsset: builder.mutation<
      BrokerWatchlist,
      { accountId: string; watchlistId: string; symbol: string }
    >({
      query: ({ accountId, watchlistId, symbol }) => ({
        url: `/broker/api/v1/trading/accounts/${encodeURIComponent(accountId)}/watchlists/${encodeURIComponent(watchlistId)}`,
        method: "POST",
        body: { symbol },
      }),
      invalidatesTags: ["Watchlist"],
    }),
    removeWatchlistAsset: builder.mutation<
      null,
      { accountId: string; watchlistId: string; symbol: string }
    >({
      query: ({ accountId, watchlistId, symbol }) => ({
        url: `/broker/api/v1/trading/accounts/${encodeURIComponent(accountId)}/watchlists/${encodeURIComponent(watchlistId)}/${encodeURIComponent(symbol)}`,
        method: "DELETE",
        responseHandler: async (response) => {
          await response.text();
          return null;
        },
      }),
      invalidatesTags: ["Watchlist"],
    }),
  }),
});

export const {
  useGetAchRelationshipsQuery,
  useCreateAchRelationshipMutation,
  useDeleteAchRelationshipMutation,
  useGetTransfersQuery,
  useCreateTransferMutation,
  useCancelTransferMutation,
  useGetAccountsQuery,
  useCreateAccountMutation,
  useGetTradingAccountQuery,
  useUpdateAccountConfigurationsMutation,
  useGetActivitiesQuery,
  useGetDocumentsQuery,
  useGetDocumentUrlMutation,
  useGetPositionQuery,
  useClosePositionMutation,
  useCloseAllPositionsMutation,
  useGetOrderQuery,
  useCancelOrderMutation,
  useCancelAllOrdersMutation,
  useReplaceOrderMutation,
  useGetAssetsQuery,
  useGetAssetQuery,
  useGetMarketClockQuery,
  useGetPositionsQuery,
  useGetPortfolioHistoryQuery,
  useGetOrdersQuery,
  useCreateOrderMutation,
  useGetWatchlistsQuery,
  useGetWatchlistQuery,
  useCreateWatchlistMutation,
  useAddWatchlistAssetMutation,
  useRemoveWatchlistAssetMutation,
} = brokerApi;

export const getApiErrorMessage = (error: unknown): string => {
  if (typeof error === "object" && error !== null && "data" in error) {
    const data = error.data;
    if (typeof data === "string") return data;
    if (typeof data === "object" && data !== null) {
      // The API relays Alpaca's specific reason as brokerMessage.
      if ("brokerMessage" in data && typeof data.brokerMessage === "string" && data.brokerMessage)
        return data.brokerMessage;
      if ("message" in data && typeof data.message === "string")
        return data.message;
      if ("detail" in data && typeof data.detail === "string")
        return data.detail;
      if ("title" in data && typeof data.title === "string")
        return data.title;
    }
  }

  if (typeof error === "object" && error !== null && "error" in error) {
    const message = error.error;
    if (typeof message === "string") return message;
  }

  if (error instanceof Error) return error.message;
  return "The request could not be completed.";
};

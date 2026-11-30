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

export interface BrokerAccount {
  id: string;
  account_number?: string | null;
  status?: BrokerAccountStatus;
  currency?: string;
  created_at?: string;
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

export interface BrokerTradingAccount {
  id: string;
  equity: string;
  cash: string;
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

export interface BrokerOrder {
  id: string;
  symbol: string;
  qty?: string | null;
  side: string;
  type?: string;
  status?: string;
  submitted_at?: string;
}

export interface BrokerWatchlistSummary {
  id: string;
  account_id: string;
  name: string;
}

export interface BrokerWatchlist extends BrokerWatchlistSummary {
  assets: BrokerAsset[];
}

export interface BrokerMarketClock {
  phase: string;
  phase_until: string;
  is_market_day: boolean;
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
  timeframe: string;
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
    getTransfers: builder.query<BrokerTransfer[], string>({
      query: (accountId) => ({
        url: `${accountPath(accountId)}/transfers`,
        params: { limit: 10 },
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
      query: () => "/broker/api/v2/clock",
    }),
    getPositions: builder.query<BrokerPosition[], string>({
      query: (accountId) =>
        `/broker/api/v1/trading/accounts/${encodeURIComponent(accountId)}/positions`,
      providesTags: ["Position"],
    }),
    getPortfolioHistory: builder.query<
      BrokerPortfolioHistory,
      { accountId: string; period: string }
    >({
      query: ({ accountId, period }) => ({
        url: `/broker/api/v1/trading/accounts/${encodeURIComponent(accountId)}/account/portfolio/history`,
        params: { period },
      }),
      providesTags: (_result, _error, { accountId }) => [
        { type: "PortfolioHistory", id: accountId },
      ],
    }),
    getOrders: builder.query<BrokerOrder[], string>({
      query: (accountId) => ({
        url: `/broker/api/v1/trading/accounts/${encodeURIComponent(accountId)}/orders`,
        params: { status: "all", limit: 100 },
      }),
      providesTags: ["Order"],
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

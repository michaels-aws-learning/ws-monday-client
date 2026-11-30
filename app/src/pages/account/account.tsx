import { useAuth0 } from "@auth0/auth0-react";
import { Settings2 } from "lucide-react";
import { Link } from "react-router-dom";
import {
  dateOnly,
  dateTime,
  labelize,
  maskTail,
  money,
  yesNo,
} from "../../components/account/account-format";
import { DetailList, EmptyState, NoAccount, QueryState, Section, StatusBadge } from "../../components/account/account-ui";
import { useGetTradingAccountQuery, type BrokerAccount } from "../../redux/api/broker-api";
import { useBrokerAccount } from "../../redux/api/use-broker-account";
import { countryName } from "../onboarding/reference-data";
import { AccountDocuments } from "./account-documents";

const range = (min?: string, max?: string) =>
  min === undefined && max === undefined
    ? "—"
    : max === undefined
      ? `${money(min)}+`
      : `${money(min)} – ${money(max)}`;

const list = (values?: string[] | null) => (values?.length ? values.map(labelize).join(", ") : "—");

const optionsLevels = ["Disabled", "Covered calls / cash-secured puts", "Long calls & puts", "Spreads & straddles"];

const ProfileSections = ({ account }: { account: BrokerAccount }) => {
  const { contact, identity, disclosures, trusted_contact: trusted } = account;
  const address = contact
    ? [
        [...(contact.street_address ?? []), contact.unit].filter(Boolean).join(", "),
        [contact.city, contact.state, contact.postal_code].filter(Boolean).join(", "),
        contact.country ? countryName(contact.country) : undefined,
      ]
        .filter(Boolean)
        .join(" · ")
    : undefined;
  const disclosureFlags = disclosures
    ? [
        disclosures.is_control_person && "Control person of a public company",
        disclosures.is_affiliated_exchange_or_finra && "Affiliated with an exchange or FINRA",
        disclosures.is_politically_exposed && "Politically exposed person",
        disclosures.immediate_family_exposed && "Immediate family politically exposed",
      ].filter(Boolean)
    : [];

  return (
    <>
      <Section eyebrow="Profile" title="Personal information">
        <DetailList
          columns={1}
          items={[
            {
              label: "Legal name",
              value: [identity?.given_name, identity?.middle_name, identity?.family_name].filter(Boolean).join(" "),
            },
            { label: "Date of birth", value: dateOnly(identity?.date_of_birth) },
            { label: "Email", value: contact?.email_address },
            { label: "Phone", value: contact?.phone_number },
            { label: "Address", value: address },
            { label: "Citizenship", value: identity?.country_of_citizenship && countryName(identity.country_of_citizenship) },
            { label: "Country of birth", value: identity?.country_of_birth && countryName(identity.country_of_birth) },
            { label: "Tax residence", value: identity?.country_of_tax_residence && countryName(identity.country_of_tax_residence) },
            { label: "Tax ID", value: identity?.tax_id ? `${labelize(identity.tax_id_type)} ${maskTail(identity.tax_id)}` : labelize(identity?.tax_id_type) },
            identity?.permanent_resident !== undefined && { label: "Permanent resident", value: yesNo(identity.permanent_resident) },
            identity?.visa_type && { label: "Visa", value: `${identity.visa_type}, expires ${dateOnly(identity.visa_expiration_date)}` },
            { label: "Marital status", value: labelize(identity?.marital_status) },
            { label: "Dependents", value: identity?.number_of_dependents?.toString() },
          ]}
        />
      </Section>

      <Section eyebrow="Profile" title="Financial profile">
        <DetailList
          columns={1}
          items={[
            { label: "Funding sources", value: list(identity?.funding_source) },
            { label: "Annual income", value: range(identity?.annual_income_min, identity?.annual_income_max) },
            { label: "Liquid net worth", value: range(identity?.liquid_net_worth_min, identity?.liquid_net_worth_max) },
            { label: "Total net worth", value: range(identity?.total_net_worth_min, identity?.total_net_worth_max) },
            { label: "Stock experience", value: labelize(identity?.investment_experience_with_stocks) },
            { label: "Options experience", value: labelize(identity?.investment_experience_with_options) },
            { label: "Investment objective", value: labelize(account.investment_objective) },
            { label: "Time horizon", value: labelize(account.investment_time_horizon) },
            { label: "Liquidity needs", value: labelize(account.liquidity_needs) },
            { label: "Risk tolerance", value: labelize(account.risk_tolerance) },
          ]}
        />
      </Section>

      <Section eyebrow="Profile" title="Employment & disclosures">
        <DetailList
          columns={1}
          items={[
            { label: "Employment status", value: labelize(disclosures?.employment_status) },
            disclosures?.employer_name && { label: "Employer", value: disclosures.employer_name },
            disclosures?.employment_position && { label: "Position", value: disclosures.employment_position },
            disclosures?.employment_sector && { label: "Industry", value: labelize(disclosures.employment_sector) },
            disclosures?.employer_address && { label: "Employer address", value: disclosures.employer_address },
            {
              label: "Regulatory disclosures",
              value: disclosureFlags.length ? disclosureFlags.join("; ") : "None",
            },
            ...(disclosures?.context ?? []).map((context, index) => ({
              label: `${labelize(context.context_type)} ${index + 1}`,
              value:
                context.company_name ??
                [context.given_name, context.family_name].filter(Boolean).join(" "),
            })),
          ]}
        />
      </Section>

      <Section eyebrow="Profile" title="Trusted contact">
        {trusted ? (
          <DetailList
            columns={1}
            items={[
              { label: "Name", value: `${trusted.given_name} ${trusted.family_name}` },
              { label: "Email", value: trusted.email_address },
              { label: "Phone", value: trusted.phone_number },
              trusted.street_address?.length && {
                label: "Address",
                value: [...trusted.street_address, trusted.city, trusted.state, trusted.postal_code].filter(Boolean).join(", "),
              },
            ]}
          />
        ) : (
          <EmptyState>No trusted contact on file.</EmptyState>
        )}
      </Section>

      <Section eyebrow="Legal" title="Signed agreements" className="span-2">
        {account.agreements?.length ? (
          <div className="account-table-wrap">
            <table className="account-table">
              <thead>
                <tr>
                  <th>Agreement</th>
                  <th>Signed</th>
                  <th>Revision</th>
                  <th>IP address</th>
                </tr>
              </thead>
              <tbody>
                {account.agreements.map((agreement) => (
                  <tr key={agreement.agreement}>
                    <td>{labelize(agreement.agreement)}</td>
                    <td>{dateTime(agreement.signed_at)}</td>
                    <td>{agreement.revision ?? "—"}</td>
                    <td>{agreement.ip_address ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState>No agreements on file.</EmptyState>
        )}
      </Section>
    </>
  );
};

export default function Account() {
  const { user } = useAuth0();
  const { account, accountId, isLoading, error } = useBrokerAccount();
  const tradingQuery = useGetTradingAccountQuery(accountId ?? "", { skip: !accountId });
  const trading = tradingQuery.data;

  if (isLoading) return <div className="auth-loading">Loading your account…</div>;
  if (!accountId) return <NoAccount />;

  const name =
    [account?.identity?.given_name, account?.identity?.family_name].filter(Boolean).join(" ") || user?.name;

  return (
    <div className="page-wrap account-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Brokerage account</p>
          <h1>{name}</h1>
          <div className="account-heading-meta">
            {account?.status && <StatusBadge status={account.status} />}
            <span>Account {account?.account_number ?? trading?.account_number ?? "pending"}</span>
            <span>·</span>
            <span>{labelize(account?.account_type ?? "trading")} account</span>
            {account?.created_at && (
              <>
                <span>·</span>
                <span>Opened {dateOnly(account.created_at)}</span>
              </>
            )}
          </div>
        </div>
        <Link to="/settings" className="account-link">
          <Settings2 size={13} /> Trading settings
        </Link>
      </div>

      {error && <p className="error-message" role="alert">Couldn't load your account profile.</p>}

      <QueryState isLoading={tradingQuery.isLoading} error={tradingQuery.error} loadingText="Loading balances…">
        {trading && (
          <>
            <div className="account-figures">
              <div className="account-figure highlight">
                <span>Total equity</span>
                <strong>{money(trading.equity)}</strong>
                <small>Previous close {money(trading.last_equity)}</small>
              </div>
              <div className="account-figure">
                <span>Cash</span>
                <strong>{money(trading.cash)}</strong>
                <small>Withdrawable {money(trading.cash_withdrawable)}</small>
              </div>
              <div className="account-figure">
                <span>Buying power</span>
                <strong>{money(trading.buying_power)}</strong>
                <small>{trading.multiplier ? `${trading.multiplier}× multiplier` : "—"}</small>
              </div>
              <div className="account-figure">
                <span>Invested</span>
                <strong>{money(trading.position_market_value ?? trading.long_market_value)}</strong>
                <small>Short {money(trading.short_market_value)}</small>
              </div>
            </div>

            <div className="account-grid">
              <Section eyebrow="Balances" title="Cash & buying power">
                <DetailList
                  columns={1}
                  items={[
                    { label: "Cash", value: money(trading.cash) },
                    { label: "Transferable cash", value: money(trading.cash_transferable) },
                    { label: "Withdrawable cash", value: money(trading.cash_withdrawable) },
                    { label: "Buying power", value: money(trading.buying_power) },
                    { label: "Reg T buying power", value: money(trading.regt_buying_power), hint: "Overnight buying power under Regulation T." },
                    { label: "Non-marginable buying power", value: money(trading.non_marginable_buying_power), hint: "Buying power for securities that can't be bought on margin." },
                    { label: "Options buying power", value: money(trading.options_buying_power) },
                    { label: "Margin multiplier", value: trading.multiplier ? `${trading.multiplier}×` : "—" },
                    { label: "SMA", value: money(trading.sma), hint: "Special memorandum account." },
                    { label: "Balance as of", value: dateOnly(trading.balance_asof) },
                  ]}
                />
              </Section>

              <Section eyebrow="Balances" title="Equity, margin & fees">
                <DetailList
                  columns={1}
                  items={[
                    { label: "Equity", value: money(trading.equity) },
                    { label: "Previous close equity", value: money(trading.last_equity) },
                    { label: "Long market value", value: money(trading.long_market_value) },
                    { label: "Short market value", value: money(trading.short_market_value) },
                    { label: "Initial margin", value: money(trading.initial_margin) },
                    { label: "Maintenance margin", value: money(trading.maintenance_margin) },
                    { label: "Previous maintenance margin", value: money(trading.last_maintenance_margin) },
                    { label: "Accrued fees", value: money(trading.accrued_fees) },
                    { label: "Pending regulatory fees", value: money(trading.pending_reg_taf_fees) },
                    trading.pending_transfer_in && { label: "Pending deposits", value: money(trading.pending_transfer_in) },
                    { label: "Pending withdrawals", value: money(trading.pending_transfer_out) },
                  ]}
                />
              </Section>

              <Section eyebrow="Status" title="Account status & features" className="span-2">
                <DetailList
                  columns={3}
                  items={[
                    { label: "Account status", value: <StatusBadge status={trading.status ?? account?.status} /> },
                    trading.crypto_status && { label: "Crypto status", value: <StatusBadge status={trading.crypto_status} /> },
                    { label: "Trading", value: trading.trading_blocked ? <StatusBadge status="DISABLED" label="Blocked" /> : "Allowed" },
                    { label: "Transfers", value: trading.transfers_blocked ? <StatusBadge status="DISABLED" label="Blocked" /> : "Allowed" },
                    { label: "Account blocked", value: yesNo(trading.account_blocked) },
                    { label: "Trading paused by you", value: yesNo(trading.trade_suspended_by_user) },
                    { label: "Short selling", value: trading.shorting_enabled ? "Enabled" : "Disabled" },
                    { label: "Options level", value: optionsLevels[trading.options_trading_level ?? 0] ?? "—", hint: `Approved up to level ${trading.options_approved_level ?? 0}.` },
                    { label: "Enabled assets", value: list(account?.enabled_assets) },
                    { label: "Instant ACH", value: account?.instant_ach_blocked ? "Blocked" : yesNo(account?.allow_instant_ach) },
                    { label: "Dividend reinvestment", value: yesNo(account?.drip?.equities_dividend_reinvestments ?? false) },
                    account?.cash_interest?.USD && { label: "Cash interest", value: `${labelize(account.cash_interest.USD.status)} (${account.cash_interest.USD.apr_tier_name ?? "default"})` },
                    account?.kyc_results?.summary && { label: "Identity verification", value: <StatusBadge status={account.kyc_results.summary} label={account.kyc_results.summary === "pass" ? "Passed" : "Needs review"} /> },
                    { label: "Currency", value: trading.currency ?? account?.currency },
                    { label: "Account ID", value: <small>{accountId}</small> },
                  ]}
                />
              </Section>
            </div>
          </>
        )}
      </QueryState>

      <div className="account-grid" style={{ marginTop: 13 }}>
        {account && <ProfileSections account={account} />}
        <AccountDocuments accountId={accountId} />
      </div>
    </div>
  );
}

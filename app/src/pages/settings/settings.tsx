import { useState, type FormEvent } from "react";
import { labelize, yesNo } from "../../components/account/account-format";
import { DetailList, NoAccount, QueryState, Section } from "../../components/account/account-ui";
import { Button } from "../../components/ui/button";
import {
  getApiErrorMessage,
  useGetTradingAccountQuery,
  useUpdateAccountConfigurationsMutation,
  type BrokerAccountConfigurations,
} from "../../redux/api/broker-api";
import { useBrokerAccount } from "../../redux/api/use-broker-account";

type BooleanSetting = {
  [K in keyof BrokerAccountConfigurations]-?: NonNullable<BrokerAccountConfigurations[K]> extends boolean ? K : never;
}[keyof BrokerAccountConfigurations];

const toggles: { key: BooleanSetting; title: string; description: string; invert?: boolean }[] = [
  {
    key: "suspend_trade",
    title: "Pause trading",
    description: "Blocks new orders until you turn this off. Existing positions stay as they are.",
  },
  {
    key: "fractional_trading",
    title: "Fractional shares",
    description: "Buy and sell fractions of a share, or invest a dollar amount.",
  },
  {
    key: "no_shorting",
    title: "Allow short selling",
    description: "When off, your account is long-only and can't sell shares it doesn't own.",
    invert: true,
  },
  {
    key: "disable_overnight_trading",
    title: "Overnight trading",
    description: "Trade during the overnight session, when available.",
    invert: true,
  },
  {
    key: "ptp_no_exception_entry",
    title: "Publicly traded partnerships",
    description:
      "Allow buying PTPs that don't qualify for the withholding exception. These can carry a 10% withholding on sale proceeds.",
  },
];

const marginOptions = [
  { value: "1", label: "1× (cash account, no margin)" },
  { value: "2", label: "2× (Reg T margin)" },
  { value: "4", label: "4× (intraday margin)" },
];

const optionsOptions = [
  { value: 0, label: "Disabled" },
  { value: 1, label: "Level 1: covered calls, cash-secured puts" },
  { value: 2, label: "Level 2: buy calls and puts" },
  { value: 3, label: "Level 3: spreads and straddles" },
];

const TradingSettingsForm = ({
  accountId,
  initial,
  approvedOptionsLevel,
}: {
  accountId: string;
  initial: BrokerAccountConfigurations;
  approvedOptionsLevel: number;
}) => {
  const [draft, setDraft] = useState<BrokerAccountConfigurations>(initial);
  const [saved, setSaved] = useState(false);
  const [update, { isLoading, error }] = useUpdateAccountConfigurationsMutation();

  const changes = Object.fromEntries(
    Object.entries(draft).filter(([key, value]) => initial[key as keyof BrokerAccountConfigurations] !== value),
  ) as BrokerAccountConfigurations;
  const isDirty = Object.keys(changes).length > 0;

  const set = <K extends keyof BrokerAccountConfigurations>(key: K, value: BrokerAccountConfigurations[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setSaved(false);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!isDirty) return;
    if (changes.suspend_trade === true && !window.confirm("Pause all new trading on your account?")) return;
    try {
      await update({ accountId, configurations: changes }).unwrap();
      setSaved(true);
    } catch {
      // Shown below.
    }
  };

  return (
    <form className="account-form" onSubmit={submit}>
      {toggles.map(({ key, title, description, invert }) => {
        const raw = Boolean(draft[key]);
        return (
          <label key={key} className="account-toggle">
            <span>
              <strong>{title}</strong>
              <p>{description}</p>
            </span>
            <input
              type="checkbox"
              checked={invert ? !raw : raw}
              onChange={(event) => set(key, invert ? !event.target.checked : event.target.checked)}
            />
          </label>
        );
      })}

      <label className="account-toggle">
        <span>
          <strong>Trade confirmation emails</strong>
          <p>Get an email each time an order fills.</p>
        </span>
        <select
          value={draft.trade_confirm_email ?? "all"}
          onChange={(event) => set("trade_confirm_email", event.target.value as "all" | "none")}
        >
          <option value="all">Every fill</option>
          <option value="none">Never</option>
        </select>
      </label>

      <label className="account-toggle">
        <span>
          <strong>Maximum margin</strong>
          <p>Caps how much buying power your account can use. Margin requires at least $2,000 in equity.</p>
        </span>
        <select
          value={draft.max_margin_multiplier ?? "1"}
          onChange={(event) => set("max_margin_multiplier", event.target.value)}
        >
          {marginOptions.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
      </label>

      <label className="account-toggle">
        <span>
          <strong>Options trading level</strong>
          <p>You're approved up to level {approvedOptionsLevel}. Higher levels need a new options application.</p>
        </span>
        <select
          value={draft.max_options_trading_level ?? 0}
          onChange={(event) => set("max_options_trading_level", Number(event.target.value) as 0 | 1 | 2 | 3)}
        >
          {optionsOptions.map((option) => (
            <option key={option.value} value={option.value} disabled={option.value > approvedOptionsLevel}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      {error && <p className="error-message" role="alert">{getApiErrorMessage(error)}</p>}

      <div className="account-form-footer">
        {saved && !isDirty ? (
          <p className="account-success" role="status">Settings saved.</p>
        ) : (
          <span className="account-muted">{isDirty ? `${Object.keys(changes).length} unsaved change(s)` : "No changes"}</span>
        )}
        <Button type="button" variant="outline" disabled={!isDirty || isLoading} onClick={() => setDraft(initial)}>
          Reset
        </Button>
        <Button type="submit" className="account-primary" disabled={!isDirty || isLoading}>
          {isLoading ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </form>
  );
};

export default function Settings() {
  const { account, accountId, isLoading } = useBrokerAccount();
  const { data: trading, isLoading: isLoadingTrading, error } = useGetTradingAccountQuery(accountId ?? "", {
    skip: !accountId,
  });

  if (isLoading) return <div className="auth-loading">Loading your settings…</div>;
  if (!accountId) return <NoAccount />;

  const configurations = trading?.user_configurations ?? account?.trading_configurations ?? {};
  const admin = trading?.admin_configurations ?? {};
  const adminRestrictions = Object.entries(admin).filter(
    ([, value]) => value === true || (typeof value === "string" && value !== ""),
  );

  return (
    <div className="page-wrap account-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Account</p>
          <h1>Settings</h1>
          <p className="subheading">Control how your brokerage account trades.</p>
        </div>
      </div>

      <div className="account-grid">
        <Section eyebrow="Preferences" title="Trading settings">
          <QueryState isLoading={isLoadingTrading} error={error} loadingText="Loading settings…">
            {trading && (
              <TradingSettingsForm
                // Re-seed the form when the saved settings change.
                key={JSON.stringify(configurations)}
                accountId={accountId}
                initial={configurations}
                approvedOptionsLevel={trading.options_approved_level ?? 0}
              />
            )}
          </QueryState>
        </Section>

        <div className="account-stack">
          <Section eyebrow="Current state" title="Effective limits">
            <DetailList
              columns={1}
              items={[
                { label: "Short selling", value: trading?.shorting_enabled ? "Enabled" : "Disabled" },
                { label: "Margin multiplier in use", value: trading?.multiplier ? `${trading.multiplier}×` : "—" },
                { label: "Options level in use", value: String(trading?.options_trading_level ?? 0) },
                { label: "Trading paused", value: yesNo(trading?.trade_suspended_by_user) },
                { label: "Trading blocked", value: yesNo(trading?.trading_blocked) },
              ]}
            />
          </Section>
          <Section eyebrow="Set by your broker" title="Account restrictions">
            {adminRestrictions.length ? (
              <DetailList
                columns={1}
                items={adminRestrictions.map(([key, value]) => ({
                  label: labelize(key),
                  value: value === true ? "Yes" : String(value),
                }))}
              />
            ) : (
              <p className="account-muted">No restrictions on your account.</p>
            )}
          </Section>
        </div>
      </div>
    </div>
  );
}

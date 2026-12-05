import { Info } from "lucide-react";
import type { ReactNode } from "react";
import { CheckboxField, ChoiceField, MultiChoiceField, TextField, YesNoField } from "../onboarding/fields";
import {
  accountTypeOptions,
  assetTypeExclusionOptions,
  autonomyLevels,
  cadenceOptions,
  contributionFrequencyOptions,
  drawdownReactionOptions,
  emergencyFundOptions,
  esgOptions,
  formatUsd,
  goalTypeOptions,
  jobStabilityOptions,
  managementStyleOptions,
  modelOptions,
  modelPresets,
  addCadence,
  nearTermWithdrawalOptions,
  netWorthShareOptions,
  num,
  purposeOptions,
  rebalanceMethodOptions,
  reviewTriggerOptions,
  sectorOptions,
  taxSensitivityOptions,
  timeHorizonOptions,
  withdrawalStyleOptions,
  type PlanField,
  type PlanStepProps,
} from "./plan-model";

/** Account facts the questions refer to, beyond what's prefilled. */
export type PlanContext = {
  equity?: number;
  concentrationHint?: string;
  marginAvailable: boolean;
};

type StepProps = PlanStepProps & { context: PlanContext };

/** Marks an answer that came from the account, so the user knows to check it. */
const Source = ({ children }: { children: ReactNode }) => (
  <span className="plan-source">
    <Info aria-hidden /> {children}
  </span>
);

const hintFor = ({ sources }: StepProps) => (name: PlanField, fallback?: ReactNode) =>
  sources[name] ? <Source>{sources[name]}</Source> : fallback;

const Subheading = ({ title, children }: { title: string; children?: ReactNode }) => (
  <div className="plan-subheading">
    <h3>{title}</h3>
    {children && <p>{children}</p>}
  </div>
);

const Note = ({ children }: { children: ReactNode }) => <p className="onboarding-note plan-note">{children}</p>;

// ---- 1. Purpose and time horizon ----

export const PurposeStep = (props: StepProps) => {
  const { form, errors, update } = props;
  const fp = { form, errors, update };
  const hint = hintFor(props);
  return (
    <>
      <ChoiceField {...fp} name="purpose" label="What is this money for?" options={purposeOptions} hint={hint("purpose")} />
      <ChoiceField {...fp} name="timeHorizon" label="When will you need it?" options={timeHorizonOptions} hint={hint("timeHorizon")} />
      <ChoiceField
        {...fp}
        name="withdrawalStyle"
        label="When the time comes, will you take it out all at once or gradually?"
        options={withdrawalStyleOptions}
      />
      <ChoiceField {...fp} name="goalType" label="Is there a target amount or date?" options={goalTypeOptions} />
      {form.goalType === "target" && (
        <div className="onboarding-grid onboarding-section">
          <TextField {...fp} name="targetAmount" label="Target amount" inputMode="decimal" placeholder="$50,000" hint="Optional if you set a date." />
          <TextField {...fp} name="targetDate" label="Target date" type="date" hint="Optional if you set an amount." />
        </div>
      )}
    </>
  );
};

// ---- 2. Money going in and out ----

export const CashflowStep = (props: StepProps) => {
  const { form, errors, update } = props;
  const fp = { form, errors, update };
  const hint = hintFor(props);
  const adding = form.contributionFrequency && form.contributionFrequency !== "none";
  const withdrawing = form.nearTermWithdrawal === "yes" || form.nearTermWithdrawal === "maybe";
  return (
    <>
      <ChoiceField {...fp} name="contributionFrequency" label="How often do you plan to add money?" options={contributionFrequencyOptions} />
      {adding && (
        <div className="onboarding-grid onboarding-section">
          <TextField {...fp} name="contributionAmount" label="About how much each time?" inputMode="decimal" placeholder="$500" />
        </div>
      )}
      <ChoiceField
        {...fp}
        name="nearTermWithdrawal"
        label="Do you expect to withdraw anything in the next 1–3 years?"
        options={nearTermWithdrawalOptions}
        hint={hint("nearTermWithdrawal")}
      />
      {withdrawing && (
        <div className="onboarding-grid onboarding-section">
          <TextField
            {...fp}
            name="nearTermWithdrawalAmount"
            label="Roughly how much?"
            inputMode="decimal"
            placeholder="$10,000"
            hint="Optional. We'll check there's enough in cash to cover it."
          />
        </div>
      )}
      <ChoiceField
        {...fp}
        name="netWorthShare"
        label="How much of your total net worth is in this account?"
        options={netWorthShareOptions}
        hint={hint(
          "netWorthShare",
          "A small \"play\" account is managed very differently from someone's whole savings.",
        )}
      />
    </>
  );
};

// ---- 3. Risk capacity vs. risk tolerance ----

export const RiskStep = (props: StepProps) => {
  const { form, errors, update, context } = props;
  const fp = { form, errors, update };
  const hint = hintFor(props);
  const maxDrawdown = num(form.maxDrawdown);
  const dollars =
    maxDrawdown !== undefined && context.equity && context.equity > 0
      ? `About ${formatUsd((context.equity * maxDrawdown) / 100)} on today's balance.`
      : undefined;
  const sellsBeforeLimit =
    (form.drawdownReaction === "sell_all" || form.drawdownReaction === "sell_some") &&
    maxDrawdown !== undefined &&
    maxDrawdown > 25;

  return (
    <>
      <Subheading title="Capacity: what you could survive financially" />
      <ChoiceField {...fp} name="jobStability" label="How stable is your income?" options={jobStabilityOptions} hint={hint("jobStability")} />
      <ChoiceField
        {...fp}
        name="emergencyFund"
        label="How many months of expenses do you keep in cash outside this account?"
        options={emergencyFundOptions}
      />
      <div className="onboarding-questions onboarding-section">
        <YesNoField {...fp} name="hasOtherAssets" question="Do you have other savings or investments outside this account?" />
        {props.sources.hasOtherAssets && <small className="hint plan-inline-hint"><Source>{props.sources.hasOtherAssets}</Source></small>}
      </div>

      <Subheading title="Tolerance: what you could live with" />
      <ChoiceField
        {...fp}
        name="drawdownReaction"
        label="Your portfolio drops 25% in three months. What do you do?"
        options={drawdownReactionOptions}
      />
      <div className="onboarding-grid onboarding-section">
        <TextField
          {...fp}
          name="maxDrawdown"
          label="Most you could stand to lose from the peak, in %"
          inputMode="decimal"
          placeholder="20"
          hint={hint("maxDrawdown", dollars ?? "Past this point, the manager steps in.")}
        />
      </div>
      {sellsBeforeLimit && (
        <Note>
          You said you'd sell after a 25% drop, but set your limit at {maxDrawdown}%. A limit at or below 25% would
          match how you expect to react.
        </Note>
      )}
    </>
  );
};

// ---- 4. Hard limits ----

export const LimitsStep = (props: StepProps) => {
  const { form, errors, update, context } = props;
  const fp = { form, errors, update };
  const hint = hintFor(props);
  const taxable = form.accountType === "taxable";
  return (
    <>
      <div className="onboarding-grid">
        <TextField
          {...fp}
          name="maxPositionPct"
          label="Largest share any single position can take, in %"
          inputMode="decimal"
          placeholder="10"
          hint="Applies to individual companies. Broad index and bond funds are exempt."
        />
      </div>

      <Subheading title="What to avoid" />
      <MultiChoiceField {...fp} name="excludedAssetTypes" label="Asset types" options={assetTypeExclusionOptions} hint={hint("excludedAssetTypes")} />
      <MultiChoiceField {...fp} name="excludedSectors" label="Sectors" options={sectorOptions} />
      <MultiChoiceField {...fp} name="esgExclusions" label="ESG exclusions" options={esgOptions} />
      <div className="onboarding-grid onboarding-section">
        <TextField
          {...fp}
          name="excludedTickers"
          label="Specific tickers"
          placeholder="e.g. TSLA, GME"
          className="span-2"
          hint="Separate with commas or spaces."
          format={(value) => value.toUpperCase()}
        />
      </div>

      <Subheading title="Stock you hold elsewhere" />
      <div className="onboarding-questions">
        <YesNoField
          {...fp}
          name="hasOutsideConcentration"
          question="Do you hold a lot of one company's stock outside this account, such as your employer's?"
        >
          <div className="onboarding-grid">
            <TextField {...fp} name="outsideSymbol" label="Ticker" placeholder="e.g. AAPL" format={(value) => value.toUpperCase()} />
            <TextField {...fp} name="outsideValue" label="Approximate value" inputMode="decimal" placeholder="$25,000" />
          </div>
          <p className="onboarding-note">We'll count it toward your position limit so the manager doesn't add to it.</p>
        </YesNoField>
        {context.concentrationHint && !form.hasOutsideConcentration && (
          <p className="onboarding-note plan-note">{context.concentrationHint}</p>
        )}
      </div>

      <Subheading title="Taxes and leverage" />
      <ChoiceField {...fp} name="accountType" label="Account type" options={accountTypeOptions} hint={hint("accountType")} />
      <ChoiceField {...fp} name="taxSensitivity" label="How much do taxes matter to you?" options={taxSensitivityOptions} hint={hint("taxSensitivity")} />
      {taxable && (
        <div className="onboarding-section">
          <CheckboxField {...fp} name="avoidShortTermGains">
            Prefer holding winners at least a year before selling, so gains are taxed at the lower long-term rate.
          </CheckboxField>
          <CheckboxField {...fp} name="avoidWashSales">
            Avoid wash sales: don't buy back a security within 30 days of selling it at a loss.
          </CheckboxField>
        </div>
      )}
      <div className="onboarding-questions onboarding-section">
        {context.marginAvailable ? (
          <YesNoField {...fp} name="allowMargin" question="May the manager use margin or leverage?" />
        ) : (
          <p className="onboarding-note">
            <strong>No margin.</strong> Your account isn't set up for margin, so the manager will only use cash you
            have.
          </p>
        )}
      </div>
    </>
  );
};

// ---- 5. Strategy and style ----

const MixBar = ({ equity, bonds, cash }: { equity: number; bonds: number; cash: number }) => (
  <div className="plan-mix" aria-hidden>
    <span className="plan-mix-equity" style={{ flexGrow: Math.max(equity, 0) }} />
    <span className="plan-mix-bonds" style={{ flexGrow: Math.max(bonds, 0) }} />
    <span className="plan-mix-cash" style={{ flexGrow: Math.max(cash, 0) }} />
  </div>
);

export const StrategyStep = (props: StepProps) => {
  const { form, errors, update } = props;
  const fp = { form, errors, update };
  const hint = hintFor(props);
  const preset = form.model && form.model !== "custom" ? modelPresets[form.model] : undefined;
  const mix = { equity: num(form.equityPct) ?? 0, bonds: num(form.bondPct) ?? 0, cash: num(form.cashPct) ?? 0 };
  const showSchedule = form.rebalanceMethod === "schedule" || form.rebalanceMethod === "both";
  const showThreshold = form.rebalanceMethod === "threshold" || form.rebalanceMethod === "both";

  return (
    <>
      <ChoiceField
        {...fp}
        name="model"
        label="Pick a model to start from: stocks / bonds / cash"
        options={modelOptions}
        hint={preset ? preset.description : hint("model", "Set your own mix below.")}
      />
      <div className="plan-mix-wrap onboarding-section">
        <MixBar {...mix} />
        <div className="onboarding-grid plan-mix-fields">
          <TextField {...fp} name="equityPct" label="Stocks %" inputMode="decimal" />
          <TextField {...fp} name="bondPct" label="Bonds %" inputMode="decimal" />
          <TextField {...fp} name="cashPct" label="Cash %" inputMode="decimal" />
        </div>
        {form.model === "core_satellite" && (
          <div className="onboarding-grid onboarding-section">
            <TextField
              {...fp}
              name="satellitePct"
              label="Share for your own picks, in %"
              inputMode="decimal"
              hint="Part of the stock share. The rest stays in broad index funds."
            />
          </div>
        )}
        {preset && props.sources.model && <small className="hint plan-inline-hint"><Source>{props.sources.model}</Source></small>}
      </div>

      <ChoiceField
        {...fp}
        name="managementStyle"
        label="How hands-on do you want to be?"
        options={managementStyleOptions}
        hint={hint("managementStyle")}
      />
      <ChoiceField {...fp} name="rebalanceMethod" label="How should the portfolio be rebalanced?" options={rebalanceMethodOptions} />
      {(showSchedule || showThreshold) && (
        <div className="onboarding-grid onboarding-section">
          {showSchedule && (
            <ChoiceField {...fp} name="rebalanceSchedule" label="Schedule" options={cadenceOptions} className="span-2" />
          )}
          {showThreshold && (
            <TextField
              {...fp}
              name="driftThreshold"
              label="Rebalance when any part drifts by, in % points"
              inputMode="decimal"
              placeholder="5"
              hint="For example, 5 means a 60% stock target is rebalanced below 55% or above 65%."
            />
          )}
        </div>
      )}
    </>
  );
};

// ---- 6. Autonomy ----

export const AutonomyStep = (props: StepProps) => {
  const { form, errors, update } = props;
  const fp = { form, errors, update };
  return (
    <>
      <fieldset className="onboarding-fieldset plan-autonomy" aria-invalid={Boolean(errors.autonomy)}>
        <legend>Choose a level</legend>
        <div className="plan-autonomy-options" role="radiogroup">
          {autonomyLevels.map((level, index) => (
            <label key={level.value} className={form.autonomy === level.value ? "selected" : ""}>
              <input
                type="radio"
                name="autonomy"
                value={level.value}
                checked={form.autonomy === level.value}
                onChange={() => update("autonomy", level.value)}
              />
              <span className="plan-autonomy-level">Level {index + 1}</span>
              <strong>{level.label}</strong>
              <span className="plan-autonomy-summary">{level.summary}</span>
              <span className="plan-autonomy-detail">{level.detail}</span>
            </label>
          ))}
        </div>
        {errors.autonomy && <small role="alert">{errors.autonomy}</small>}
      </fieldset>
      {form.autonomy === "act" && (
        <div className="onboarding-section">
          <CheckboxField {...fp} name="acknowledgeAutomation">
            I allow the manager to place rebalancing trades in this account without asking me first, as long as they
            stay within the limits in this plan. I can lower this level at any time.
          </CheckboxField>
        </div>
      )}
      <Note>
        For now the manager reports drift and limit breaches. Trade proposals and automatic rebalancing will follow
        the level you choose here as they become available.
      </Note>
    </>
  );
};

// ---- 7. Review cadence ----

export const ReviewStep = (props: StepProps) => {
  const { form, errors, update } = props;
  const fp = { form, errors, update };
  const next = form.reviewCadence ? addCadence(new Date(), form.reviewCadence) : undefined;
  return (
    <>
      <ChoiceField
        {...fp}
        name="reviewCadence"
        label="How often should we revisit the plan?"
        options={cadenceOptions}
        hint={
          next
            ? `First review around ${next.toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" })}.`
            : "Quarterly is common."
        }
      />
      <MultiChoiceField
        {...fp}
        name="reviewTriggers"
        label="Which life events should prompt a review?"
        options={reviewTriggerOptions}
        hint="When one happens, come back and update the plan."
      />
    </>
  );
};

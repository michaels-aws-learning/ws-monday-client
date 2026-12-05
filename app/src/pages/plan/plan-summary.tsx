import { CircleAlert, CircleCheck, Info, OctagonAlert, Pencil } from "lucide-react";
import { DetailList, QueryState, Section } from "../../components/account/account-ui";
import { usePlanEvaluation, type CheckStatus, type Mix, type PlanCheck } from "./plan-checks";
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
  modelLabel,
  nearTermWithdrawalOptions,
  netWorthShareOptions,
  num,
  optionLabel,
  parseTickers,
  planSteps,
  purposeOptions,
  rebalanceMethodOptions,
  reviewTriggerOptions,
  sectorOptions,
  taxSensitivityOptions,
  timeHorizonOptions,
  withdrawalStyleOptions,
  type PlanStepId,
  type SavedPlan,
} from "./plan-model";
import type { Option } from "../onboarding/reference-data";

const list = (options: Option[], values: string[]) =>
  values.length ? values.map((value) => optionLabel(options, value)).join(", ") : "None";

const money = (value: string) => {
  const amount = num(value);
  return amount === undefined ? "—" : formatUsd(amount);
};

const statusIcon: Record<CheckStatus, typeof CircleCheck> = {
  ok: CircleCheck,
  warn: CircleAlert,
  breach: OctagonAlert,
  info: Info,
};

const statusLabel: Record<CheckStatus, string> = {
  ok: "On plan",
  warn: "Needs attention",
  breach: "Limit breached",
  info: "Note",
};

const CheckRow = ({ check }: { check: PlanCheck }) => {
  const Icon = statusIcon[check.status];
  return (
    <li className={`plan-check ${check.status}`}>
      <Icon aria-label={statusLabel[check.status]} />
      <div>
        <strong>{check.title}</strong>
        <p>{check.summary}</p>
        {check.items && (
          <ul>
            {check.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        )}
      </div>
    </li>
  );
};

const MixCompare = ({ target, actual }: { target: Mix; actual: Mix }) => {
  const rows: { key: keyof Mix; label: string }[] = [
    { key: "equity", label: "Stocks" },
    { key: "bonds", label: "Bonds" },
    { key: "cash", label: "Cash" },
  ];
  return (
    <div className="plan-compare">
      {rows.map(({ key, label }) => (
        <div key={key} className={`plan-compare-row ${key}`}>
          <span>{label}</span>
          <div className="plan-compare-track">
            <i className="actual" style={{ width: `${Math.min(Math.max(actual[key], 0), 100)}%` }} />
            <i className="target" style={{ left: `${Math.min(target[key], 100)}%` }} title={`Target ${target[key]}%`} />
          </div>
          <b>
            {actual[key].toFixed(1)}% <small>/ {target[key]}%</small>
          </b>
        </div>
      ))}
      <p className="account-muted">
        Bar: what you hold now. Marker: your target. Bond funds are recognized from a list of common bond ETFs;
        everything else counts as stock.
      </p>
    </div>
  );
};

export const PlanChecks = ({ accountId, plan }: { accountId: string; plan: SavedPlan }) => {
  const { evaluation, isLoading, error } = usePlanEvaluation(accountId, plan);
  const level = autonomyLevels.find((item) => item.value === plan.form.autonomy);
  return (
    <Section
      eyebrow="Inform"
      title="How your account compares to the plan"
      className="span-2"
      actions={
        evaluation && (
          <span className={`account-badge ${evaluation.issues ? "pending" : "positive"}`}>
            {evaluation.issues ? `${evaluation.issues} to review` : "All on plan"}
          </span>
        )
      }
    >
      <QueryState isLoading={isLoading} error={error} loadingText="Checking your holdings…">
        {evaluation && (
          <div className="plan-checks-grid">
            <MixCompare target={evaluation.target} actual={evaluation.actual} />
            <ul className="plan-checks">
              {evaluation.checks.map((check) => (
                <CheckRow key={check.id} check={check} />
              ))}
            </ul>
          </div>
        )}
        {level && level.value !== "inform" && (
          <p className="account-muted plan-checks-note">
            Your plan allows the manager to {level.value === "suggest" ? "propose trades" : "rebalance within limits"}.
            For now it only reports; that will switch on as it becomes available.
          </p>
        )}
      </QueryState>
    </Section>
  );
};

export const PlanSections = ({ plan, onEdit }: { plan: SavedPlan; onEdit: (step: PlanStepId) => void }) => {
  const { form } = plan;
  const tickers = parseTickers(form.excludedTickers);
  const taxable = form.accountType === "taxable";
  const edit = (step: PlanStepId) => (
    <button type="button" className="account-link" onClick={() => onEdit(step)}>
      <Pencil className="plan-edit-icon" aria-hidden /> Edit
    </button>
  );
  const title = (step: PlanStepId) => planSteps.find((item) => item.id === step)?.title ?? step;

  return (
    <>
      <Section eyebrow="1" title={title("purpose")} actions={edit("purpose")}>
        <DetailList
          items={[
            { label: "For", value: optionLabel(purposeOptions, form.purpose) },
            { label: "Needed in", value: optionLabel(timeHorizonOptions, form.timeHorizon) },
            { label: "Taken out", value: optionLabel(withdrawalStyleOptions, form.withdrawalStyle) },
            { label: "Target", value: form.goalType === "target" ? [form.targetAmount && money(form.targetAmount), form.targetDate && `by ${form.targetDate}`].filter(Boolean).join(" ") : optionLabel(goalTypeOptions, form.goalType) },
          ]}
        />
      </Section>
      <Section eyebrow="2" title={title("cashflow")} actions={edit("cashflow")}>
        <DetailList
          items={[
            {
              label: "Adding",
              value:
                form.contributionFrequency === "none"
                  ? "Nothing planned"
                  : `${money(form.contributionAmount)} ${optionLabel(contributionFrequencyOptions, form.contributionFrequency).toLowerCase()}`,
            },
            {
              label: "Withdrawing in 1–3 years",
              value: `${optionLabel(nearTermWithdrawalOptions, form.nearTermWithdrawal)}${num(form.nearTermWithdrawalAmount) ? `, about ${money(form.nearTermWithdrawalAmount)}` : ""}`,
            },
            { label: "Share of net worth", value: optionLabel(netWorthShareOptions, form.netWorthShare) },
          ]}
        />
      </Section>
      <Section eyebrow="3" title={title("risk")} actions={edit("risk")}>
        <DetailList
          items={[
            { label: "Income", value: optionLabel(jobStabilityOptions, form.jobStability) },
            { label: "Emergency fund", value: optionLabel(emergencyFundOptions, form.emergencyFund) },
            { label: "Other savings", value: form.hasOtherAssets ? "Yes" : "No" },
            { label: "After a 25% drop", value: optionLabel(drawdownReactionOptions, form.drawdownReaction) },
            { label: "Step in at a loss of", value: `${form.maxDrawdown}% from peak` },
          ]}
        />
      </Section>
      <Section eyebrow="4" title={title("limits")} actions={edit("limits")}>
        <DetailList
          items={[
            { label: "Largest position", value: `${form.maxPositionPct}%` },
            { label: "Asset types avoided", value: list(assetTypeExclusionOptions, form.excludedAssetTypes) },
            { label: "Sectors avoided", value: list(sectorOptions, form.excludedSectors) },
            { label: "ESG exclusions", value: list(esgOptions, form.esgExclusions) },
            { label: "Tickers avoided", value: tickers.length ? tickers.join(", ") : "None" },
            {
              label: "Held elsewhere",
              value: form.hasOutsideConcentration ? `${form.outsideSymbol.toUpperCase()}, about ${money(form.outsideValue)}` : "Nothing notable",
            },
            { label: "Account type", value: optionLabel(accountTypeOptions, form.accountType) },
            { label: "Taxes matter", value: optionLabel(taxSensitivityOptions, form.taxSensitivity) },
            taxable && {
              label: "Tax rules",
              value:
                [form.avoidShortTermGains && "Prefer long-term gains", form.avoidWashSales && "Avoid wash sales"]
                  .filter(Boolean)
                  .join(", ") || "None",
            },
            { label: "Margin", value: form.allowMargin ? "Allowed" : "Not allowed" },
          ]}
        />
      </Section>
      <Section eyebrow="5" title={title("strategy")} actions={edit("strategy")}>
        <DetailList
          items={[
            { label: "Target mix", value: modelLabel(form) },
            form.model === "core_satellite" && { label: "Own picks", value: `${form.satellitePct}% of the portfolio` },
            { label: "Style", value: optionLabel(managementStyleOptions, form.managementStyle) },
            {
              label: "Rebalancing",
              value: [
                optionLabel(rebalanceMethodOptions, form.rebalanceMethod),
                (form.rebalanceMethod === "schedule" || form.rebalanceMethod === "both") &&
                  optionLabel(cadenceOptions, form.rebalanceSchedule).toLowerCase(),
                (form.rebalanceMethod === "threshold" || form.rebalanceMethod === "both") &&
                  `at ${form.driftThreshold}-point drift`,
              ]
                .filter(Boolean)
                .join(", "),
            },
          ]}
        />
      </Section>
      <Section eyebrow="6" title={title("autonomy")} actions={edit("autonomy")}>
        <DetailList
          columns={1}
          items={[
            {
              label: autonomyLevels.find((level) => level.value === form.autonomy)?.label ?? "Level",
              value: autonomyLevels.find((level) => level.value === form.autonomy)?.summary ?? "—",
            },
          ]}
        />
      </Section>
      <Section eyebrow="7" title={title("review")} actions={edit("review")}>
        <DetailList
          items={[
            { label: "Review", value: optionLabel(cadenceOptions, form.reviewCadence) },
            { label: "Also review after", value: list(reviewTriggerOptions, form.reviewTriggers) },
          ]}
        />
      </Section>
    </>
  );
};

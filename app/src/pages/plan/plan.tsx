import { Check, ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { NoAccount } from "../../components/account/account-ui";
import { Button } from "../../components/ui/button";
import {
  getApiErrorMessage,
  useGetTradingAccountQuery,
  type BrokerAccount,
  type BrokerTradingAccount,
} from "../../redux/api/broker-api";
import { useBrokerAccount } from "../../redux/api/use-broker-account";
import { PlanChecks, PlanSections } from "./plan-summary";
import {
  AutonomyStep,
  CashflowStep,
  LimitsStep,
  PurposeStep,
  ReviewStep,
  RiskStep,
  StrategyStep,
  type PlanContext,
} from "./plan-steps";
import {
  accountHints,
  applyModel,
  autonomyLabel,
  createEmptyPlan,
  firstInvalidPlanStep,
  modelLabel,
  nextReviewDate,
  optionLabel,
  planSteps,
  prefillFromAccount,
  purposeOptions,
  timeHorizonOptions,
  validatePlanStep,
  type PlanErrors,
  type PlanField,
  type PlanForm,
  type PlanModel,
  type PlanSources,
  type PlanStepId,
  type PlanStepProps,
  type SavedPlan,
} from "./plan-model";
import { useInvestmentPlan } from "./plan-storage";
import "../onboarding/onboarding.css";
import "../../components/account/account.css";
import "./plan.css";

const MIX_FIELDS: PlanField[] = ["model", "equityPct", "bondPct", "cashPct", "satellitePct"];

const shortDate = (date: Date | string) =>
  new Date(date).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });

// ---------------------------------------------------------------------------
// Questionnaire
// ---------------------------------------------------------------------------

type WizardProps = {
  account: BrokerAccount;
  tradingAccount?: BrokerTradingAccount;
  saved?: SavedPlan;
  startStep: number;
  /** Edit one section and return to the summary, instead of walking every step. */
  single: boolean;
  onSave: (form: PlanForm, sources: PlanSources) => void;
  onCancel?: () => void;
};

const PlanWizard = ({ account, tradingAccount, saved, startStep, single, onSave, onCancel }: WizardProps) => {
  const [initial] = useState(() => {
    if (saved) return { form: saved.form, sources: saved.sources };
    const prefill = prefillFromAccount(account, tradingAccount);
    return { form: { ...createEmptyPlan(), ...prefill.form }, sources: prefill.sources };
  });
  const [form, setForm] = useState<PlanForm>(initial.form);
  const [sources, setSources] = useState<PlanSources>(initial.sources);
  const [stepIndex, setStepIndex] = useState(startStep);
  const [furthest, setFurthest] = useState(saved ? planSteps.length - 1 : startStep);
  const [errors, setErrors] = useState<PlanErrors>({});
  const formRef = useRef<HTMLFormElement>(null);

  const step = planSteps[stepIndex];
  const isLastStep = single || stepIndex === planSteps.length - 1;
  const hints = accountHints(account);
  const context: PlanContext = {
    equity: tradingAccount ? Number(tradingAccount.equity) : undefined,
    concentrationHint: hints.concentration,
    marginAvailable: hints.marginAvailable,
  };

  const goTo = (index: number) => {
    setErrors({});
    setStepIndex(index);
    setFurthest((current) => Math.max(current, index));
    formRef.current?.scrollIntoView({ block: "start" });
  };

  const update: PlanStepProps["update"] = (name, value) => {
    setForm((current) => {
      if (name === "model") return { ...current, ...applyModel(value as PlanModel) };
      const next = { ...current, [name]: value };
      // Editing a preset's numbers makes it a custom mix (core + satellite keeps its satellite).
      const presetMix = current.model && current.model !== "custom" && current.model !== "core_satellite";
      if (presetMix && (name === "equityPct" || name === "bondPct" || name === "cashPct")) next.model = "custom";
      return next;
    });
    // Once the user changes a prefilled answer, it's theirs.
    setSources((current) => {
      const names: PlanField[] = MIX_FIELDS.includes(name) ? MIX_FIELDS : [name];
      if (!names.some((field) => field in current)) return current;
      const next = { ...current };
      names.forEach((field) => delete next[field]);
      return next;
    });
    setErrors((current) => (current[name] ? { ...current, [name]: undefined } : current));
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const stepErrors = validatePlanStep(step.id, form);
    setErrors(stepErrors);
    if (Object.keys(stepErrors).length) {
      requestAnimationFrame(() => document.querySelector<HTMLElement>(".plan-form [aria-invalid='true']")?.focus());
      return;
    }
    if (!isLastStep) {
      goTo(stepIndex + 1);
      return;
    }
    // A later answer can make an earlier one invalid (e.g. "Act" with no rebalancing rule).
    const invalid = firstInvalidPlanStep(form);
    if (invalid !== -1 && invalid !== stepIndex) {
      goTo(invalid);
      setErrors(validatePlanStep(planSteps[invalid].id, form));
      return;
    }
    onSave(form, sources);
  };

  const stepProps = { form, errors, sources, update, context };
  const prefilledCount = saved ? 0 : Object.keys(initial.sources).length;

  return (
    <div className="page-wrap plan-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Portfolio manager</p>
          <h1>{saved ? "Edit your investment plan" : "Set up your investment plan"}</h1>
          <p className="subheading">
            {saved
              ? "Changes take effect when you save."
              : prefilledCount
                ? "We've filled in what we already know from your account application. Check each answer before you save."
                : "Tell us what this money is for and the rules the manager should follow."}
          </p>
        </div>
        {onCancel && (
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>

      <div className={`plan-wizard${single ? " single" : ""}`}>
        {!single && (
          <nav className="plan-progress" aria-label="Plan steps">
            <ol>
              {planSteps.map((item, index) => {
                const isActive = index === stepIndex;
                const isVisited = !isActive && index <= furthest;
                return (
                  <li key={item.id} className={isActive ? "active" : isVisited ? "done" : ""} aria-current={isActive ? "step" : undefined}>
                    <span>{isVisited ? <Check /> : index + 1}</span>
                    {isVisited ? (
                      <button type="button" className="plan-progress-link" onClick={() => goTo(index)}>
                        {item.title}
                      </button>
                    ) : (
                      item.title
                    )}
                  </li>
                );
              })}
            </ol>
          </nav>
        )}

        <form ref={formRef} className="panel plan-form onboarding-form" onSubmit={handleSubmit} noValidate>
          <header>
            <span className="eyebrow">
              {single ? "Edit section" : `Step ${stepIndex + 1} of ${planSteps.length}`}
            </span>
            <h2>{step.title}</h2>
            <p>{step.description}</p>
          </header>

          {step.id === "purpose" && <PurposeStep {...stepProps} />}
          {step.id === "cashflow" && <CashflowStep {...stepProps} />}
          {step.id === "risk" && <RiskStep {...stepProps} />}
          {step.id === "limits" && <LimitsStep {...stepProps} />}
          {step.id === "strategy" && <StrategyStep {...stepProps} />}
          {step.id === "autonomy" && <AutonomyStep {...stepProps} />}
          {step.id === "review" && <ReviewStep {...stepProps} />}

          <footer className="onboarding-actions">
            {single ? (
              <Button type="button" variant="outline" onClick={onCancel}>
                Cancel
              </Button>
            ) : (
              <Button type="button" variant="outline" disabled={stepIndex === 0} onClick={() => goTo(stepIndex - 1)}>
                <ChevronLeft /> Back
              </Button>
            )}
            <Button type="submit" className="onboarding-primary">
              {isLastStep ? "Save plan" : "Continue"}
              {isLastStep ? <Check /> : <ChevronRight />}
            </Button>
          </footer>
        </form>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Saved plan
// ---------------------------------------------------------------------------

const PlanOverview = ({
  accountId,
  plan,
  onEdit,
  onMarkReviewed,
  onReset,
}: {
  accountId: string;
  plan: SavedPlan;
  onEdit: (step?: PlanStepId) => void;
  onMarkReviewed: () => void;
  onReset: () => void;
}) => {
  const nextReview = nextReviewDate(plan);
  const reviewDue = nextReview ? nextReview <= new Date() : false;
  const figures = [
    { label: "For", value: optionLabel(purposeOptions, plan.form.purpose), detail: optionLabel(timeHorizonOptions, plan.form.timeHorizon) },
    { label: "Target mix", value: modelLabel(plan.form), detail: "Stocks / bonds / cash" },
    { label: "Limits", value: `${plan.form.maxPositionPct}% max position`, detail: `Step in at −${plan.form.maxDrawdown}% from peak` },
    { label: "Manager", value: autonomyLabel(plan.form.autonomy), detail: plan.form.autonomy === "act" ? "Within your guardrails" : plan.form.autonomy === "suggest" ? "Waits for your approval" : "Reports only" },
  ];

  return (
    <div className="page-wrap account-page plan-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Portfolio manager</p>
          <h1>Investment plan</h1>
          <div className="account-heading-meta">
            <span>Updated {shortDate(plan.updatedAt)}</span>
            {nextReview && (
              <span className={`account-badge ${reviewDue ? "pending" : "neutral"}`}>
                {reviewDue ? "Review due" : `Next review ${shortDate(nextReview)}`}
              </span>
            )}
          </div>
        </div>
        <div className="plan-heading-actions">
          <Link to="/portfolio" className="account-link">
            Back to portfolio
          </Link>
          <Button variant="outline" onClick={onMarkReviewed} title="Confirm the plan still fits and restart the review clock">
            Still fits
          </Button>
          <Button className="onboarding-primary" onClick={() => onEdit()}>
            Review & edit
          </Button>
        </div>
      </div>

      <div className="account-figures">
        {figures.map((figure) => (
          <div className="account-figure" key={figure.label}>
            <span>{figure.label}</span>
            <strong className="plan-figure-value">{figure.value}</strong>
            <small>{figure.detail}</small>
          </div>
        ))}
      </div>

      <div className="account-grid">
        <PlanChecks accountId={accountId} plan={plan} />
        <PlanSections plan={plan} onEdit={onEdit} />
      </div>

      <div className="plan-footer">
        <p className="account-muted">
          This plan is saved in this browser for now. It isn't shared with other devices yet.
        </p>
        <button type="button" className="account-link danger" onClick={onReset}>
          <RotateCcw className="plan-edit-icon" aria-hidden /> Start over
        </button>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

type Editing = { step: number; single: boolean };

export default function InvestmentPlan() {
  const { account, accountId, isLoading, error } = useBrokerAccount();
  const { data: tradingAccount, isLoading: isLoadingTrading } = useGetTradingAccountQuery(accountId ?? "", {
    skip: !accountId,
  });
  const { plan, save, markReviewed, clear } = useInvestmentPlan(accountId);
  const [editing, setEditing] = useState<Editing | null>(null);

  if (isLoading || isLoadingTrading) return <div className="auth-loading">Loading your account…</div>;
  if (error)
    return (
      <div className="auth-loading error-message" role="alert">
        {getApiErrorMessage(error)}
      </div>
    );
  if (!account || !accountId) return <NoAccount />;

  if (!plan || editing)
    return (
      <PlanWizard
        // Remount when switching between sections so the form starts from the saved plan.
        key={editing ? `${editing.step}-${editing.single}` : "new"}
        account={account}
        tradingAccount={tradingAccount}
        saved={plan}
        startStep={editing?.step ?? 0}
        single={editing?.single ?? false}
        onSave={(form, sources) => {
          save(form, sources, { reviewed: !editing?.single });
          setEditing(null);
          window.scrollTo({ top: 0 });
        }}
        onCancel={plan ? () => setEditing(null) : undefined}
      />
    );

  return (
    <PlanOverview
      accountId={accountId}
      plan={plan}
      onEdit={(step) =>
        setEditing(step ? { step: planSteps.findIndex((item) => item.id === step), single: true } : { step: 0, single: false })
      }
      onMarkReviewed={markReviewed}
      onReset={() => {
        if (window.confirm("Delete this plan and start the questionnaire again?")) clear();
      }}
    />
  );
}

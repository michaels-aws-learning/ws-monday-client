import { useAuth0 } from "@auth0/auth0-react";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "../../components/ui/button";
import { useAccountClaims } from "../../context/account-claims-context";
import { getPublicIpv4 } from "../../lib/public-ip";
import { getApiErrorMessage, useCreateAccountMutation } from "../../redux/api/broker-api";
import { AddressStep } from "./client-details/address-step";
import { PersonalStep } from "./client-details/personal-step";
import { DisclosuresStep } from "./kyc/disclosures-step";
import { EmploymentStep } from "./kyc/employment-step";
import { FinancialStep } from "./kyc/financial-step";
import { TaxStep } from "./kyc/tax-step";
import { TrustedContactStep } from "./kyc/trusted-contact-step";
import {
  createInitialForm,
  firstInvalidStep,
  hasTrustedContact,
  steps,
  toAccountRequest,
  validateStep,
  type FormErrors,
  type OnboardingForm,
  type StepId,
  type StepProps,
} from "./onboarding-model";
import { ReviewStep } from "./review-step";
import "./onboarding.css";

const DRAFT_KEY = "ws-monday-onboarding-draft";

/** Restores in-progress answers after a reload. The tax ID is never stored. */
const loadDraft = (userId: string | undefined, fallback: OnboardingForm) => {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return { form: fallback, step: 0 };
    const draft = JSON.parse(raw) as { userId?: string; step?: number; form?: Partial<OnboardingForm> };
    if (draft.userId !== userId) return { form: fallback, step: 0 };
    return {
      form: { ...fallback, ...draft.form, taxId: "" },
      step: Math.min(Math.max(draft.step ?? 0, 0), steps.length - 1),
    };
  } catch {
    return { form: fallback, step: 0 };
  }
};

const saveDraft = (userId: string | undefined, step: number, form: OnboardingForm) => {
  // Keep the SSN/tax ID out of browser storage.
  const { taxId: _taxId, ...rest } = form;
  void _taxId;
  sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ userId, step, form: rest }));
};

const groups = ["Client details", "KYC", "Agreements"] as const;

export default function Onboarding() {
  const { user, logout } = useAuth0();
  const { refresh: refreshClaims } = useAccountClaims();
  const [createAccount, { isLoading: isCreating, error: submitError, reset: resetSubmit }] =
    useCreateAccountMutation();
  const [initial] = useState(() => loadDraft(user?.sub, createInitialForm(user)));
  const [form, setForm] = useState<OnboardingForm>(initial.form);
  const [stepIndex, setStepIndex] = useState(initial.step);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);
  const [isResolvingIp, setIsResolvingIp] = useState(false);
  const [ipError, setIpError] = useState<string>();
  const panelRef = useRef<HTMLElement>(null);
  const isSubmitting = isCreating || isResolvingIp;

  const step = steps[stepIndex];
  const isLastStep = stepIndex === steps.length - 1;

  useEffect(() => {
    if (!submitted) saveDraft(user?.sub, stepIndex, form);
  }, [form, stepIndex, submitted, user?.sub]);

  const goTo = (index: number) => {
    setErrors({});
    setStepIndex(index);
    panelRef.current?.scrollTo({ top: 0 });
    window.scrollTo({ top: 0 });
  };

  const update: StepProps["update"] = (name, value) => {
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => (current[name] ? { ...current, [name]: undefined } : current));
    if (submitError) resetSubmit();
    if (ipError) setIpError(undefined);
  };

  const refreshStatus = async () => {
    setIsCheckingStatus(true);
    try {
      // Re-issues the tokens so the updated claims are picked up. Once
      // account_setup_required is no longer true, App routes into the workspace.
      await refreshClaims();
    } catch {
      // Stay on the confirmation screen; the user can retry.
    } finally {
      setIsCheckingStatus(false);
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const stepErrors = validateStep(step.id, form);
    setErrors(stepErrors);
    if (Object.keys(stepErrors).length) {
      document.querySelector<HTMLElement>("[aria-invalid='true']")?.focus();
      return;
    }

    if (!isLastStep) {
      goTo(stepIndex + 1);
      return;
    }

    const invalidIndex = firstInvalidStep(form);
    if (invalidIndex !== -1 && invalidIndex !== stepIndex) {
      goTo(invalidIndex);
      setErrors(validateStep(steps[invalidIndex].id, form));
      return;
    }

    setIpError(undefined);
    setIsResolvingIp(true);
    let ipAddress: string;
    try {
      ipAddress = await getPublicIpv4();
    } catch {
      setIpError(
        "We couldn't confirm your IP address, which is required to sign the agreements. Turn off any ad or tracker blocker for this site and try again.",
      );
      return;
    } finally {
      setIsResolvingIp(false);
    }

    try {
      await createAccount(toAccountRequest(form, ipAddress)).unwrap();
      sessionStorage.removeItem(DRAFT_KEY);
      setSubmitted(true);
      await refreshStatus();
    } catch {
      // Shown through the mutation's `error`.
    }
  };

  const stepProps: StepProps = { form, errors, update };
  const editStep = (stepId: StepId) => goTo(steps.findIndex((s) => s.id === stepId));

  const submitErrorMessage = (() => {
    if (ipError) return ipError;
    if (!submitError) return undefined;
    if ("status" in submitError && submitError.status === 409)
      return "An account already exists for this email address. Contact support if you think this is a mistake.";
    return getApiErrorMessage(submitError);
  })();

  return (
    <main className="onboarding-shell">
      <aside className="onboarding-aside">
        <span className="eyebrow">Wall Street Monday / Account setup</span>
        <h1>
          Let's open your
          <br />
          <em>brokerage account.</em>
        </h1>
        <p>
          U.S. regulations require us to verify who you are before you can
          trade. It takes about 5 minutes.
        </p>
        <nav className="onboarding-progress" aria-label="Onboarding progress">
          {groups.map((group) => (
            <div key={group} className="onboarding-progress-group">
              <span className="onboarding-progress-label">{group}</span>
              <ol className="onboarding-steps">
                {steps.map((s, index) =>
                  s.group !== group ? null : (
                    <li
                      key={s.id}
                      className={
                        submitted || index < stepIndex ? "done" : index === stepIndex ? "active" : ""
                      }
                      aria-current={index === stepIndex && !submitted ? "step" : undefined}
                    >
                      <span>{submitted || index < stepIndex ? <Check /> : index + 1}</span>
                      {index < stepIndex && !submitted ? (
                        <button type="button" className="onboarding-link" onClick={() => goTo(index)}>
                          {s.title}
                        </button>
                      ) : (
                        s.title
                      )}
                    </li>
                  ),
                )}
              </ol>
            </div>
          ))}
        </nav>
      </aside>

      <section className="onboarding-panel" ref={panelRef}>
        <div className="onboarding-top">
          <span>{user?.email}</span>
          <Button
            variant="ghost"
            size="xs"
            onClick={() => {
              sessionStorage.removeItem(DRAFT_KEY);
              logout({ logoutParams: { returnTo: window.location.origin } });
            }}
          >
            Log out
          </Button>
        </div>

        {submitted ? (
          <div className="onboarding-done" role="status">
            <span className="onboarding-done-icon">
              <Check />
            </span>
            <h2>Application submitted</h2>
            <p>
              We're verifying your details. Most applications are approved within
              a few minutes, but some need a manual review. You'll be taken to
              your workspace as soon as your account is ready.
            </p>
            <Button className="onboarding-primary" onClick={refreshStatus} disabled={isCheckingStatus}>
              {isCheckingStatus ? "Checking…" : "Check status"} <ChevronRight />
            </Button>
          </div>
        ) : (
          <form className="onboarding-form" onSubmit={handleSubmit} noValidate>
            <header>
              <span className="eyebrow">
                {step.group} · Step {stepIndex + 1} of {steps.length}
              </span>
              <h2>{step.title}</h2>
              <p>{step.description}</p>
            </header>

            {step.id === "personal" && <PersonalStep {...stepProps} />}
            {step.id === "address" && <AddressStep {...stepProps} />}
            {step.id === "tax" && <TaxStep {...stepProps} />}
            {step.id === "employment" && <EmploymentStep {...stepProps} />}
            {step.id === "financial" && <FinancialStep {...stepProps} />}
            {step.id === "disclosures" && <DisclosuresStep {...stepProps} />}
            {step.id === "trusted-contact" && <TrustedContactStep {...stepProps} />}
            {step.id === "review" && <ReviewStep {...stepProps} onEdit={editStep} />}

            {submitErrorMessage && (
              <div className="error-message" role="alert">
                {submitErrorMessage}
              </div>
            )}

            <footer className="onboarding-actions">
              <Button
                type="button"
                variant="outline"
                disabled={stepIndex === 0 || isSubmitting}
                onClick={() => goTo(stepIndex - 1)}
              >
                <ChevronLeft /> Back
              </Button>
              <Button type="submit" className="onboarding-primary" disabled={isSubmitting}>
                {isLastStep
                  ? isSubmitting
                    ? "Submitting…"
                    : "Open my account"
                  : step.id === "trusted-contact" && !hasTrustedContact(form)
                    ? "Skip"
                    : "Continue"}
                <ChevronRight />
              </Button>
            </footer>
          </form>
        )}
      </section>
    </main>
  );
}

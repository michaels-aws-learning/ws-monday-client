import { ShieldCheck, Target } from "lucide-react";
import { Link } from "react-router-dom";
import { usePlanEvaluation } from "./plan-checks";
import { autonomyLabel, modelLabel } from "./plan-model";
import { useInvestmentPlan } from "./plan-storage";
import "./plan.css";

/** Portfolio page entry point: invites setup, or summarizes the plan and how the account compares. */
export const PlanBanner = ({ accountId }: { accountId: string }) => {
  const { plan } = useInvestmentPlan(accountId);
  const { evaluation } = usePlanEvaluation(accountId, plan);

  if (!plan)
    return (
      <section className="plan-banner" aria-label="Investment plan">
        <div>
          <Target aria-hidden />
          <div>
            <strong>Set up your investment plan</strong>
            <span>
              Tell us what this money is for and the limits to respect. We've already filled in what we know from your
              account.
            </span>
          </div>
        </div>
        <Link to="/portfolio/plan">Start</Link>
      </section>
    );

  const issues = evaluation?.issues ?? 0;
  return (
    <section className="plan-banner" aria-label="Investment plan">
      <div>
        <ShieldCheck aria-hidden />
        <div>
          <strong>
            {modelLabel(plan.form)} · {autonomyLabel(plan.form.autonomy)}
          </strong>
          <span>
            {evaluation
              ? issues
                ? `${issues} item${issues > 1 ? "s" : ""} to review against your plan.`
                : "Your holdings are within your plan."
              : "Checking your holdings against your plan…"}
          </span>
        </div>
      </div>
      <Link to="/portfolio/plan">View plan</Link>
    </section>
  );
};

import type { ReactNode } from "react";
import { CheckboxField } from "./fields";
import {
  employmentSectorOptions,
  employmentStatusOptions,
  experienceOptions,
  foreignTaxIdTypeOptions,
  fundingSourceOptions,
  hasTrustedContact,
  investmentObjectiveOptions,
  isUsTaxResident,
  liquidityNeedsOptions,
  maritalStatusOptions,
  needsResidencyStatus,
  needsVisa,
  riskToleranceOptions,
  steps,
  timeHorizonOptions,
  usTaxIdTypeOptions,
  type StepId,
  type StepProps,
} from "./onboarding-model";
import { countryName, findRange, incomeRanges, netWorthRanges, type Option } from "./reference-data";

const labelOf = (options: Option[], value: string) =>
  options.find((option) => option.value === value)?.label ?? "—";

const Section = ({
  stepId,
  onEdit,
  children,
}: {
  stepId: StepId;
  onEdit: (stepId: StepId) => void;
  children: ReactNode;
}) => (
  <section className="onboarding-review-section">
    <header>
      <h3>{steps.find((step) => step.id === stepId)?.title}</h3>
      <button type="button" className="onboarding-link" onClick={() => onEdit(stepId)}>
        Edit
      </button>
    </header>
    <dl>{children}</dl>
  </section>
);

const Row = ({ label, value }: { label: string; value: ReactNode }) => (
  <>
    <dt>{label}</dt>
    <dd>{value || "—"}</dd>
  </>
);

const yesNo = (value: boolean) => (value ? "Yes" : "No");

export const ReviewStep = ({ onEdit, ...props }: StepProps & { onEdit: (stepId: StepId) => void }) => {
  const { form } = props;
  const taxIdLast4 = form.taxId.replace(/[^0-9A-Za-z]/g, "").slice(-4);

  return (
    <>
      <div className="onboarding-review">
        <Section stepId="personal" onEdit={onEdit}>
          <Row label="Name" value={[form.givenName, form.middleName, form.familyName].filter(Boolean).join(" ")} />
          <Row label="Date of birth" value={form.dateOfBirth} />
          <Row label="Email" value={form.email} />
          <Row label="Phone" value={form.phone} />
          <Row label="Marital status" value={labelOf(maritalStatusOptions, form.maritalStatus)} />
          <Row label="Dependents" value={form.dependents} />
        </Section>

        <Section stepId="address" onEdit={onEdit}>
          <Row
            label="Address"
            value={
              <>
                {[form.street1, form.street2, form.unit].filter(Boolean).join(", ")}
                <br />
                {[form.city, form.state, form.postalCode].filter(Boolean).join(", ")}
                <br />
                {countryName(form.country)}
              </>
            }
          />
        </Section>

        <Section stepId="tax" onEdit={onEdit}>
          <Row label="Tax residence" value={countryName(form.taxResidence)} />
          <Row label="Citizenship" value={countryName(form.citizenship)} />
          <Row label="Country of birth" value={countryName(form.birthCountry)} />
          <Row
            label="Tax ID"
            value={
              form.taxIdType === "NOT_SPECIFIED"
                ? "Not provided"
                : `${labelOf(isUsTaxResident(form) ? usTaxIdTypeOptions : foreignTaxIdTypeOptions, form.taxIdType)} ending ${taxIdLast4}`
            }
          />
          {needsResidencyStatus(form) && (
            <Row label="Permanent resident" value={form.permanentResident === "yes" ? "Yes" : "No"} />
          )}
          {needsVisa(form) && <Row label="Visa" value={`${form.visaType}, expires ${form.visaExpiration}`} />}
        </Section>

        <Section stepId="employment" onEdit={onEdit}>
          <Row label="Status" value={labelOf(employmentStatusOptions, form.employmentStatus)} />
          {form.employmentStatus === "employed" && (
            <>
              <Row label="Employer" value={form.employerName} />
              <Row label="Job title" value={form.employmentPosition} />
              <Row label="Industry" value={labelOf(employmentSectorOptions, form.employmentSector)} />
            </>
          )}
        </Section>

        <Section stepId="financial" onEdit={onEdit}>
          <Row
            label="Funding"
            value={fundingSourceOptions
              .filter((option) => form.fundingSources.includes(option.value))
              .map((option) => option.label)
              .join(", ")}
          />
          <Row label="Annual income" value={findRange(incomeRanges, form.annualIncome)?.label} />
          <Row label="Liquid net worth" value={findRange(netWorthRanges, form.liquidNetWorth)?.label} />
          <Row label="Total net worth" value={findRange(netWorthRanges, form.totalNetWorth)?.label} />
          <Row label="Stocks experience" value={labelOf(experienceOptions, form.stockExperience)} />
          <Row label="Options experience" value={labelOf(experienceOptions, form.optionsExperience)} />
          <Row label="Objective" value={labelOf(investmentObjectiveOptions, form.investmentObjective)} />
          <Row label="Time horizon" value={labelOf(timeHorizonOptions, form.timeHorizon)} />
          <Row label="Liquidity needs" value={labelOf(liquidityNeedsOptions, form.liquidityNeeds)} />
          <Row label="Risk tolerance" value={labelOf(riskToleranceOptions, form.riskTolerance)} />
        </Section>

        <Section stepId="disclosures" onEdit={onEdit}>
          <Row label="Control person" value={yesNo(form.isControlPerson)} />
          <Row label="Exchange / FINRA affiliated" value={yesNo(form.isAffiliated)} />
          <Row label="Politically exposed" value={yesNo(form.isPoliticallyExposed)} />
          <Row label="Family politically exposed" value={yesNo(form.familyExposed)} />
        </Section>

        <Section stepId="trusted-contact" onEdit={onEdit}>
          <Row
            label="Trusted contact"
            value={
              hasTrustedContact(form)
                ? `${form.trustedGivenName} ${form.trustedFamilyName}${form.trustedEmail ? `, ${form.trustedEmail}` : ""}${form.trustedPhone ? `, ${form.trustedPhone}` : ""}`
                : "None"
            }
          />
        </Section>
      </div>

      <div className="onboarding-agreements">
        <CheckboxField {...props} name="acceptCustomerAgreement">
          I have read, understood, and agree to the <strong>Customer Agreement</strong>,
          including the pre-dispute arbitration clause.
        </CheckboxField>
        <CheckboxField {...props} name="acceptAccountAgreement">
          I have read, understood, and agree to the <strong>Account Agreement</strong>.
        </CheckboxField>
        <CheckboxField {...props} name="acceptMarginAgreement">
          <em>Optional:</em> I want a margin account and agree to the{" "}
          <strong>Margin Agreement</strong>. I understand the risks of trading on margin.
        </CheckboxField>
        <CheckboxField {...props} name="certify">
          I certify that the information I've provided is true and correct, and I
          authorize you to verify my identity.
        </CheckboxField>
      </div>
    </>
  );
};

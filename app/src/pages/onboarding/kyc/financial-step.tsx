import { ChoiceField, SelectField } from "../fields";
import {
  experienceOptions,
  fundingSourceOptions,
  investmentObjectiveOptions,
  liquidityNeedsOptions,
  riskToleranceOptions,
  timeHorizonOptions,
  type StepProps,
} from "../onboarding-model";
import { incomeRanges, netWorthRanges } from "../reference-data";

export const FinancialStep = (props: StepProps) => {
  const { form, errors, update } = props;
  const toggleFunding = (value: (typeof form.fundingSources)[number]) =>
    update(
      "fundingSources",
      form.fundingSources.includes(value)
        ? form.fundingSources.filter((source) => source !== value)
        : [...form.fundingSources, value],
    );

  return (
    <>
      <fieldset className="onboarding-fieldset" aria-invalid={Boolean(errors.fundingSources)}>
        <legend>Where will the money in this account come from?</legend>
        <div className="onboarding-chips">
          {fundingSourceOptions.map((option) => (
            <label key={option.value} className={form.fundingSources.includes(option.value) ? "selected" : ""}>
              <input
                type="checkbox"
                checked={form.fundingSources.includes(option.value)}
                onChange={() => toggleFunding(option.value)}
              />
              {option.label}
            </label>
          ))}
        </div>
        {errors.fundingSources && <small role="alert">{errors.fundingSources}</small>}
      </fieldset>

      <div className="onboarding-grid onboarding-section">
        <SelectField {...props} name="annualIncome" label="Annual income" options={incomeRanges} />
        <SelectField
          {...props}
          name="liquidNetWorth"
          label="Liquid net worth"
          options={netWorthRanges}
          hint="Cash and investments you could sell quickly."
        />
        <SelectField
          {...props}
          name="totalNetWorth"
          label="Total net worth"
          options={netWorthRanges}
          hint="Everything you own minus what you owe."
        />
      </div>

      <div className="onboarding-grid onboarding-section">
        <ChoiceField {...props} name="stockExperience" label="Experience investing in stocks" options={experienceOptions} />
        <ChoiceField {...props} name="optionsExperience" label="Experience trading options" options={experienceOptions} />
      </div>

      <ChoiceField {...props} name="investmentObjective" label="Primary investment objective" options={investmentObjectiveOptions} />
      <ChoiceField {...props} name="timeHorizon" label="How long do you plan to invest?" options={timeHorizonOptions} />
      <ChoiceField {...props} name="liquidityNeeds" label="How important is quick access to this money?" options={liquidityNeedsOptions} />
      <ChoiceField {...props} name="riskTolerance" label="Risk tolerance" options={riskToleranceOptions} />
    </>
  );
};

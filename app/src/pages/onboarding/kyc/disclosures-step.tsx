import { SelectField, TextField, YesNoField } from "../fields";
import { firmFields, type FirmPrefix, type StepProps } from "../onboarding-model";
import { countries, usStates } from "../reference-data";

const FirmFields = ({ prefix, ...props }: StepProps & { prefix: FirmPrefix }) => {
  const f = firmFields[prefix];
  const isUs = props.form[f.country] === "USA";
  return (
    <div className="onboarding-grid">
      <TextField {...props} name={f.name} label="Company name" className="span-2" />
      <TextField {...props} name={f.street} label="Company street address" className="span-2" />
      <TextField {...props} name={f.city} label="City" />
      {isUs ? (
        <SelectField {...props} name={f.state} label="State" options={usStates} />
      ) : (
        <TextField {...props} name={f.state} label="State / province (optional)" />
      )}
      <SelectField {...props} name={f.country} label="Country" options={countries} />
      <TextField {...props} name={f.email} label="Compliance department email" type="email" />
    </div>
  );
};

export const DisclosuresStep = (props: StepProps) => (
  <div className="onboarding-questions">
    <YesNoField
      {...props}
      name="isControlPerson"
      question="Are you a control person of a publicly traded company? This means a director, officer, or shareholder of 10% or more."
    >
      <FirmFields {...props} prefix="controlFirm" />
    </YesNoField>

    <YesNoField
      {...props}
      name="isAffiliated"
      question="Are you affiliated with or employed by a stock exchange, a member firm of an exchange, FINRA, or a municipal securities broker-dealer?"
    >
      <p className="onboarding-note">
        We'll need a letter from your compliance department approving this account.
      </p>
      <FirmFields {...props} prefix="affiliateFirm" />
    </YesNoField>

    <YesNoField
      {...props}
      name="isPoliticallyExposed"
      question="Are you a senior political figure, such as a current or former senior official of a government, political party, or government-owned company?"
    />

    <YesNoField
      {...props}
      name="familyExposed"
      question="Is an immediate family member a senior political figure, or does any of the above apply to them?"
    >
      <div className="onboarding-grid">
        <TextField {...props} name="familyGivenName" label="Family member's first name" />
        <TextField {...props} name="familyFamilyName" label="Family member's last name" />
      </div>
    </YesNoField>

    {(props.form.isControlPerson ||
      props.form.isAffiliated ||
      props.form.isPoliticallyExposed ||
      props.form.familyExposed) && (
      <p className="onboarding-note">
        Answering yes doesn't stop you from opening an account, but it will need
        a manual review before trading is enabled.
      </p>
    )}
  </div>
);

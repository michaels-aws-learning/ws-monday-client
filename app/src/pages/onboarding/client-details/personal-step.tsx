import { SelectField, TextField } from "../fields";
import { maritalStatusOptions, type StepProps } from "../onboarding-model";

export const PersonalStep = (props: StepProps) => (
  <div className="onboarding-grid">
    <TextField {...props} name="givenName" label="First name" autoComplete="given-name" />
    <TextField {...props} name="middleName" label="Middle name (optional)" autoComplete="additional-name" />
    <TextField {...props} name="familyName" label="Last name" autoComplete="family-name" />
    <TextField
      {...props}
      name="dateOfBirth"
      label="Date of birth"
      type="date"
      autoComplete="bday"
      max={new Date().toISOString().slice(0, 10)}
    />
    <TextField {...props} name="email" label="Email" type="email" autoComplete="email" />
    <TextField
      {...props}
      name="phone"
      label="Mobile phone"
      type="tel"
      autoComplete="tel"
      placeholder="+1 555 555 0100"
      hint="Include your country code if you're outside the US."
    />
    <SelectField {...props} name="maritalStatus" label="Marital status" options={maritalStatusOptions} />
    <TextField
      {...props}
      name="dependents"
      label="Number of dependents"
      type="number"
      min={0}
      max={20}
      inputMode="numeric"
    />
  </div>
);

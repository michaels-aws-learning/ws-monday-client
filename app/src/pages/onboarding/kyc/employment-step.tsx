import { ChoiceField, SelectField, TextField } from "../fields";
import {
  employmentSectorOptions,
  employmentStatusOptions,
  type StepProps,
} from "../onboarding-model";

export const EmploymentStep = (props: StepProps) => (
  <>
    <ChoiceField {...props} name="employmentStatus" label="Employment status" options={employmentStatusOptions} />
    {props.form.employmentStatus === "employed" && (
      <div className="onboarding-grid onboarding-section">
        <TextField {...props} name="employerName" label="Employer name" autoComplete="organization" />
        <TextField {...props} name="employmentPosition" label="Job title" autoComplete="organization-title" />
        <SelectField {...props} name="employmentSector" label="Industry" options={employmentSectorOptions} />
        <TextField {...props} name="employerAddress" label="Employer address" placeholder="Street, city, state" />
      </div>
    )}
  </>
);

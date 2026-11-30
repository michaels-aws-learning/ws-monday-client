import { TextField } from "../fields";
import type { StepProps } from "../onboarding-model";

export const TrustedContactStep = (props: StepProps) => (
  <>
    <p className="onboarding-note">
      A trusted contact is someone 18 or older we can reach if we can't get hold
      of you, or if we're concerned about your health or possible financial
      exploitation. They can't see your account or make trades. You can skip
      this step.
    </p>
    <div className="onboarding-grid onboarding-section">
      <TextField {...props} name="trustedGivenName" label="First name" />
      <TextField {...props} name="trustedFamilyName" label="Last name" />
      <TextField {...props} name="trustedEmail" label="Email" type="email" />
      <TextField {...props} name="trustedPhone" label="Phone" type="tel" placeholder="+1 555 555 0100" />
    </div>
  </>
);

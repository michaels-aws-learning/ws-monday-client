import { SelectField, TextField } from "../fields";
import type { StepProps } from "../onboarding-model";
import { countries, usStates } from "../reference-data";

export const AddressStep = (props: StepProps) => {
  const isUs = props.form.country === "USA";

  return (
    <div className="onboarding-grid">
      <SelectField
        {...props}
        name="country"
        label="Country"
        options={countries}
        autoComplete="country"
        className="span-2"
      />
      <TextField {...props} name="street1" label="Street address" autoComplete="address-line1" className="span-2" />
      <TextField {...props} name="street2" label="Address line 2 (optional)" autoComplete="address-line2" />
      <TextField {...props} name="unit" label="Apt / unit (optional)" />
      <TextField {...props} name="city" label="City" autoComplete="address-level2" />
      {isUs ? (
        <SelectField {...props} name="state" label="State" options={usStates} autoComplete="address-level1" />
      ) : (
        <TextField {...props} name="state" label="State / province" autoComplete="address-level1" />
      )}
      <TextField
        {...props}
        name="postalCode"
        label={isUs ? "ZIP code" : "Postal code"}
        autoComplete="postal-code"
        inputMode={isUs ? "numeric" : "text"}
      />
    </div>
  );
};

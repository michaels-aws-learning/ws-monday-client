import { ChoiceField, SelectField, TextField } from "../fields";
import {
  foreignTaxIdTypeOptions,
  formatUsTaxId,
  isUsTaxResident,
  needsDepartureDate,
  needsResidencyStatus,
  needsVisa,
  usTaxIdTypeOptions,
  visaTypeOptions,
  type StepProps,
} from "../onboarding-model";
import { countries } from "../reference-data";

export const TaxStep = (props: StepProps) => {
  const { form } = props;
  const usResident = isUsTaxResident(form);

  // Tax ID types depend on the tax residence; reset the type when it flips.
  const update: StepProps["update"] = (name, value) => {
    props.update(name, value);
    if (name === "taxResidence") {
      const nowUs = value === "USA";
      if (nowUs !== usResident) {
        props.update("taxIdType", nowUs ? "USA_SSN" : "");
        props.update("taxId", "");
      }
    }
  };
  const fieldProps = { ...props, update };

  return (
    <>
      <div className="onboarding-grid">
        <SelectField {...fieldProps} name="taxResidence" label="Country of tax residence" options={countries} />
        <SelectField {...fieldProps} name="citizenship" label="Country of citizenship" options={countries} />
        <SelectField {...fieldProps} name="birthCountry" label="Country of birth" options={countries} />
        <SelectField
          {...fieldProps}
          name="taxIdType"
          label="Tax ID type"
          options={usResident ? usTaxIdTypeOptions : foreignTaxIdTypeOptions}
        />
        {form.taxIdType !== "NOT_SPECIFIED" && (
          <TextField
            {...fieldProps}
            name="taxId"
            label={form.taxIdType === "USA_ITIN" ? "ITIN" : usResident ? "Social Security number" : "Tax ID number"}
            autoComplete="off"
            inputMode={usResident ? "numeric" : "text"}
            placeholder={usResident ? "123-45-6789" : undefined}
            format={usResident ? formatUsTaxId : undefined}
            hint="Encrypted and used only to verify your identity and for tax reporting."
            className="span-2"
          />
        )}
      </div>

      {needsResidencyStatus(form) && (
        <ChoiceField
          {...fieldProps}
          name="permanentResident"
          label="Are you a lawful permanent resident of the US (green card holder)?"
          options={[
            { value: "yes", label: "Yes" },
            { value: "no", label: "No, I hold a visa" },
          ]}
        />
      )}

      {needsVisa(form) && (
        <div className="onboarding-grid onboarding-section">
          <SelectField {...fieldProps} name="visaType" label="Visa type" options={visaTypeOptions} />
          <TextField {...fieldProps} name="visaExpiration" label="Visa expiration date" type="date" />
          {needsDepartureDate(form) && (
            <TextField {...fieldProps} name="departureDate" label="Date of departure from the USA" type="date" />
          )}
        </div>
      )}
    </>
  );
};

import type {
  BrokerAgreement,
  BrokerDisclosureContext,
  BrokerEmploymentSector,
  BrokerEmploymentStatus,
  BrokerFundingSource,
  BrokerInvestmentExperience,
  BrokerInvestmentObjective,
  BrokerInvestmentTimeHorizon,
  BrokerLiquidityNeeds,
  BrokerMaritalStatus,
  BrokerRiskTolerance,
  BrokerTaxIdType,
  CreateBrokerAccount,
} from "../../redux/api/broker-api";
import { findRange, incomeRanges, netWorthRanges, type Option } from "./reference-data";

// ---------------------------------------------------------------------------
// Form state. Everything is a string/boolean so inputs stay controlled; it is
// converted to Alpaca's AccountCreationRequest shape in `toAccountRequest`.
// ---------------------------------------------------------------------------

export type OnboardingForm = {
  // Client details: personal
  givenName: string;
  middleName: string;
  familyName: string;
  dateOfBirth: string;
  email: string;
  phone: string;
  maritalStatus: BrokerMaritalStatus | "";
  dependents: string;
  // Client details: address
  street1: string;
  street2: string;
  unit: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  // KYC: tax & citizenship
  taxResidence: string;
  citizenship: string;
  birthCountry: string;
  taxIdType: BrokerTaxIdType | "";
  taxId: string;
  permanentResident: "" | "yes" | "no";
  visaType: string;
  visaExpiration: string;
  departureDate: string;
  // KYC: employment
  employmentStatus: BrokerEmploymentStatus | "";
  employmentSector: BrokerEmploymentSector | "";
  employerName: string;
  employerAddress: string;
  employmentPosition: string;
  // KYC: financial profile
  fundingSources: BrokerFundingSource[];
  annualIncome: string;
  liquidNetWorth: string;
  totalNetWorth: string;
  stockExperience: BrokerInvestmentExperience | "";
  optionsExperience: BrokerInvestmentExperience | "";
  investmentObjective: BrokerInvestmentObjective | "";
  timeHorizon: BrokerInvestmentTimeHorizon | "";
  liquidityNeeds: BrokerLiquidityNeeds | "";
  riskTolerance: BrokerRiskTolerance | "";
  // KYC: disclosures
  isControlPerson: boolean;
  controlFirmName: string;
  controlFirmStreet: string;
  controlFirmCity: string;
  controlFirmState: string;
  controlFirmCountry: string;
  controlFirmEmail: string;
  isAffiliated: boolean;
  affiliateFirmName: string;
  affiliateFirmStreet: string;
  affiliateFirmCity: string;
  affiliateFirmState: string;
  affiliateFirmCountry: string;
  affiliateFirmEmail: string;
  isPoliticallyExposed: boolean;
  familyExposed: boolean;
  familyGivenName: string;
  familyFamilyName: string;
  // KYC: trusted contact (optional)
  trustedGivenName: string;
  trustedFamilyName: string;
  trustedEmail: string;
  trustedPhone: string;
  // Agreements
  acceptCustomerAgreement: boolean;
  acceptAccountAgreement: boolean;
  acceptMarginAgreement: boolean;
  certify: boolean;
};

export type FieldName = keyof OnboardingForm;
export type FormErrors = Partial<Record<FieldName, string>>;

export type StepProps = {
  form: OnboardingForm;
  errors: FormErrors;
  update: <K extends FieldName>(name: K, value: OnboardingForm[K]) => void;
};

export const createInitialForm = (user?: {
  email?: string;
  given_name?: string;
  family_name?: string;
  phone_number?: string;
}): OnboardingForm => ({
  givenName: user?.given_name ?? "",
  middleName: "",
  familyName: user?.family_name ?? "",
  dateOfBirth: "",
  email: user?.email ?? "",
  phone: user?.phone_number ?? "",
  maritalStatus: "",
  dependents: "0",
  street1: "",
  street2: "",
  unit: "",
  city: "",
  state: "",
  postalCode: "",
  country: "USA",
  taxResidence: "USA",
  citizenship: "USA",
  birthCountry: "USA",
  taxIdType: "USA_SSN",
  taxId: "",
  permanentResident: "",
  visaType: "",
  visaExpiration: "",
  departureDate: "",
  employmentStatus: "",
  employmentSector: "",
  employerName: "",
  employerAddress: "",
  employmentPosition: "",
  fundingSources: [],
  annualIncome: "",
  liquidNetWorth: "",
  totalNetWorth: "",
  stockExperience: "",
  optionsExperience: "",
  investmentObjective: "",
  timeHorizon: "",
  liquidityNeeds: "",
  riskTolerance: "",
  isControlPerson: false,
  controlFirmName: "",
  controlFirmStreet: "",
  controlFirmCity: "",
  controlFirmState: "",
  controlFirmCountry: "USA",
  controlFirmEmail: "",
  isAffiliated: false,
  affiliateFirmName: "",
  affiliateFirmStreet: "",
  affiliateFirmCity: "",
  affiliateFirmState: "",
  affiliateFirmCountry: "USA",
  affiliateFirmEmail: "",
  isPoliticallyExposed: false,
  familyExposed: false,
  familyGivenName: "",
  familyFamilyName: "",
  trustedGivenName: "",
  trustedFamilyName: "",
  trustedEmail: "",
  trustedPhone: "",
  acceptCustomerAgreement: false,
  acceptAccountAgreement: false,
  acceptMarginAgreement: false,
  certify: false,
});

// ---------------------------------------------------------------------------
// Option lists (values are Alpaca enum values).
// ---------------------------------------------------------------------------

export const maritalStatusOptions: Option<BrokerMaritalStatus>[] = [
  { value: "SINGLE", label: "Single" },
  { value: "MARRIED", label: "Married" },
  { value: "DIVORCED", label: "Divorced" },
  { value: "WIDOWED", label: "Widowed" },
];

export const usTaxIdTypeOptions: Option<BrokerTaxIdType>[] = [
  { value: "USA_SSN", label: "Social Security number (SSN)" },
  { value: "USA_ITIN", label: "Individual taxpayer ID (ITIN)" },
];

export const foreignTaxIdTypeOptions: Option<BrokerTaxIdType>[] = [
  { value: "NATIONAL_ID", label: "National ID" },
  { value: "PASSPORT", label: "Passport" },
  { value: "PERMANENT_RESIDENT", label: "Permanent resident card" },
  { value: "DRIVER_LICENSE", label: "Driver's license" },
  { value: "OTHER_GOV_ID", label: "Other government ID" },
  { value: "NOT_SPECIFIED", label: "I don't have a tax ID" },
];

export const visaTypeOptions: Option[] = [
  "B1", "B2", "DACA", "E1", "E2", "E3", "F1", "G4", "H1B", "J1", "L1", "O1", "TN1", "OTHER",
].map((value) => ({ value, label: value === "OTHER" ? "Other" : value }));

export const employmentStatusOptions: Option<BrokerEmploymentStatus>[] = [
  { value: "employed", label: "Employed" },
  { value: "unemployed", label: "Unemployed" },
  { value: "student", label: "Student" },
  { value: "retired", label: "Retired" },
];

export const employmentSectorOptions: Option<BrokerEmploymentSector>[] = [
  { value: "agriculture", label: "Agriculture" },
  { value: "business_management", label: "Business management" },
  { value: "computers_and_it", label: "Computers & IT" },
  { value: "construction", label: "Construction" },
  { value: "education", label: "Education" },
  { value: "finance", label: "Finance" },
  { value: "government", label: "Government" },
  { value: "healthcare", label: "Healthcare" },
  { value: "hospitality", label: "Hospitality" },
  { value: "manufacturing", label: "Manufacturing" },
  { value: "marketing", label: "Marketing" },
  { value: "media", label: "Media" },
  { value: "science", label: "Science" },
  { value: "self_employed", label: "Self-employed" },
  { value: "transportation", label: "Transportation" },
  { value: "other", label: "Other" },
];

export const fundingSourceOptions: Option<BrokerFundingSource>[] = [
  { value: "employment_income", label: "Employment income" },
  { value: "investments", label: "Investments" },
  { value: "savings", label: "Savings" },
  { value: "business_income", label: "Business income" },
  { value: "inheritance", label: "Inheritance" },
  { value: "family", label: "Family" },
];

export const experienceOptions: Option<BrokerInvestmentExperience>[] = [
  { value: "none", label: "None" },
  { value: "1_to_5_years", label: "1–5 years" },
  { value: "over_5_years", label: "Over 5 years" },
];

export const investmentObjectiveOptions: Option<BrokerInvestmentObjective>[] = [
  { value: "growth", label: "Growth" },
  { value: "balance_preserve_wealth_with_growth", label: "Balance growth with preserving wealth" },
  { value: "preserve_wealth", label: "Preserve wealth" },
  { value: "generate_income", label: "Generate income" },
  { value: "market_speculation", label: "Market speculation" },
];

export const timeHorizonOptions: Option<BrokerInvestmentTimeHorizon>[] = [
  { value: "less_than_1_year", label: "Less than 1 year" },
  { value: "1_to_2_years", label: "1–2 years" },
  { value: "3_to_5_years", label: "3–5 years" },
  { value: "6_to_10_years", label: "6–10 years" },
  { value: "more_than_10_years", label: "More than 10 years" },
];

export const liquidityNeedsOptions: Option<BrokerLiquidityNeeds>[] = [
  { value: "very_important", label: "Very important" },
  { value: "important", label: "Important" },
  { value: "somewhat_important", label: "Somewhat important" },
  { value: "does_not_matter", label: "Doesn't matter" },
];

export const riskToleranceOptions: Option<BrokerRiskTolerance>[] = [
  { value: "conservative", label: "Conservative" },
  { value: "moderate", label: "Moderate" },
  { value: "significant_risk", label: "Significant risk" },
];

// ---------------------------------------------------------------------------
// Derived rules
// ---------------------------------------------------------------------------

export const isUsTaxResident = (form: OnboardingForm) => form.taxResidence === "USA";

/** Non-citizen US tax residents must tell us their residency / visa status. */
export const needsResidencyStatus = (form: OnboardingForm) =>
  isUsTaxResident(form) && form.citizenship !== "USA";

export const needsVisa = (form: OnboardingForm) =>
  needsResidencyStatus(form) && form.permanentResident === "no";

export const needsDepartureDate = (form: OnboardingForm) =>
  needsVisa(form) && (form.visaType === "B1" || form.visaType === "B2");

export const needsState = (form: OnboardingForm) =>
  form.country === "USA" || isUsTaxResident(form);

const digitsOnly = (value: string) => value.replace(/\D/g, "");

/** Normalizes to +<country code><number>; bare 10-digit numbers are assumed US. */
export const normalizePhone = (value: string) => {
  const trimmed = value.trim();
  if (!trimmed) return "";
  const digits = digitsOnly(trimmed);
  if (trimmed.startsWith("+")) return `+${digits}`;
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  return `+${digits}`;
};

const isValidPhone = (value: string) => /^\+[1-9]\d{6,14}$/.test(normalizePhone(value));
const isValidEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

const parseDate = (value: string) => {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? undefined : date;
};

const today = () => {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return now;
};

const isAdult = (dateOfBirth: string) => {
  const dob = parseDate(dateOfBirth);
  if (!dob) return false;
  const adult = new Date(dob);
  adult.setFullYear(dob.getFullYear() + 18);
  return adult <= today();
};

export const formatUsTaxId = (value: string) => {
  const digits = digitsOnly(value).slice(0, 9);
  if (digits.length <= 3) return digits;
  if (digits.length <= 5) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
  return `${digits.slice(0, 3)}-${digits.slice(3, 5)}-${digits.slice(5)}`;
};

// ---------------------------------------------------------------------------
// Steps
// ---------------------------------------------------------------------------

export type StepId =
  | "personal"
  | "address"
  | "tax"
  | "employment"
  | "financial"
  | "disclosures"
  | "trusted-contact"
  | "review";

export type StepDefinition = {
  id: StepId;
  group: "Client details" | "KYC" | "Agreements";
  title: string;
  description: string;
};

export const steps: StepDefinition[] = [
  { id: "personal", group: "Client details", title: "About you", description: "Your legal name exactly as it appears on your government ID." },
  { id: "address", group: "Client details", title: "Home address", description: "Your residential address. P.O. boxes aren't accepted." },
  { id: "tax", group: "KYC", title: "Tax & citizenship", description: "Required to verify your identity and report to tax authorities." },
  { id: "employment", group: "KYC", title: "Employment", description: "Regulators require us to know your employment status." },
  { id: "financial", group: "KYC", title: "Financial profile", description: "Helps us make sure investing here is suitable for you." },
  { id: "disclosures", group: "KYC", title: "Disclosures", description: "Regulatory questions. Most people answer no to all of them." },
  { id: "trusted-contact", group: "KYC", title: "Trusted contact", description: "Optional. Someone we may contact if we can't reach you or suspect financial exploitation." },
  { id: "review", group: "Agreements", title: "Review & agree", description: "Check your details, then sign the account agreements." },
];

type Validator = (form: OnboardingForm, errors: FormErrors) => void;

const requireField = (form: OnboardingForm, errors: FormErrors, name: FieldName, label: string) => {
  const value = form[name];
  if (typeof value === "string" && !value.trim()) errors[name] = `${label} is required.`;
};

export type FirmPrefix = "controlFirm" | "affiliateFirm";

export const firmFields = {
  controlFirm: {
    name: "controlFirmName",
    street: "controlFirmStreet",
    city: "controlFirmCity",
    state: "controlFirmState",
    country: "controlFirmCountry",
    email: "controlFirmEmail",
  },
  affiliateFirm: {
    name: "affiliateFirmName",
    street: "affiliateFirmStreet",
    city: "affiliateFirmCity",
    state: "affiliateFirmState",
    country: "affiliateFirmCountry",
    email: "affiliateFirmEmail",
  },
} as const satisfies Record<FirmPrefix, Record<string, FieldName>>;

const validateFirm = (form: OnboardingForm, errors: FormErrors, prefix: FirmPrefix) => {
  const f = firmFields[prefix];
  requireField(form, errors, f.name, "Company name");
  requireField(form, errors, f.street, "Street address");
  requireField(form, errors, f.city, "City");
  requireField(form, errors, f.country, "Country");
  if (form[f.country] === "USA") requireField(form, errors, f.state, "State");
  if (!isValidEmail(form[f.email])) errors[f.email] = "Enter the company's compliance email.";
};

const validators: Record<StepId, Validator> = {
  personal: (form, errors) => {
    requireField(form, errors, "givenName", "First name");
    requireField(form, errors, "familyName", "Last name");
    if (!parseDate(form.dateOfBirth)) errors.dateOfBirth = "Date of birth is required.";
    else if (!isAdult(form.dateOfBirth)) errors.dateOfBirth = "You must be at least 18 years old.";
    if (!isValidEmail(form.email)) errors.email = "Enter a valid email address.";
    if (!isValidPhone(form.phone)) errors.phone = "Enter a phone number, including country code if outside the US.";
    requireField(form, errors, "maritalStatus", "Marital status");
    const dependents = Number(form.dependents);
    if (!/^\d+$/.test(form.dependents) || dependents > 20)
      errors.dependents = "Enter a number from 0 to 20.";
  },
  address: (form, errors) => {
    requireField(form, errors, "street1", "Street address");
    if (/\bp\.?\s*o\.?\s*box\b/i.test(`${form.street1} ${form.street2}`))
      errors.street1 = "Enter a residential address, not a P.O. box.";
    requireField(form, errors, "city", "City");
    requireField(form, errors, "country", "Country");
    if (needsState(form)) requireField(form, errors, "state", "State");
    if (form.country === "USA") {
      if (!/^\d{5}(-\d{4})?$/.test(form.postalCode.trim()))
        errors.postalCode = "Enter a valid ZIP code.";
    } else {
      requireField(form, errors, "postalCode", "Postal code");
    }
  },
  tax: (form, errors) => {
    requireField(form, errors, "taxResidence", "Country of tax residence");
    requireField(form, errors, "citizenship", "Country of citizenship");
    requireField(form, errors, "birthCountry", "Country of birth");
    requireField(form, errors, "taxIdType", "Tax ID type");

    if (isUsTaxResident(form)) {
      const digits = digitsOnly(form.taxId);
      if (form.taxIdType !== "USA_SSN" && form.taxIdType !== "USA_ITIN")
        errors.taxIdType = "US tax residents must provide an SSN or ITIN.";
      if (digits.length !== 9) errors.taxId = "Enter all 9 digits.";
      else if (form.taxIdType === "USA_ITIN" && !digits.startsWith("9"))
        errors.taxId = "An ITIN starts with 9.";
      else if (
        form.taxIdType === "USA_SSN" &&
        (/^(000|666|9)/.test(digits) || digits.slice(3, 5) === "00" || digits.slice(5) === "0000")
      )
        errors.taxId = "Enter a valid Social Security number.";
    } else if (form.taxIdType !== "NOT_SPECIFIED") {
      requireField(form, errors, "taxId", "Tax ID");
    }

    if (needsResidencyStatus(form) && !form.permanentResident)
      errors.permanentResident = "Tell us whether you're a permanent resident.";
    if (needsVisa(form)) {
      requireField(form, errors, "visaType", "Visa type");
      const expiry = parseDate(form.visaExpiration);
      if (!expiry) errors.visaExpiration = "Visa expiration date is required.";
      else if (expiry <= today()) errors.visaExpiration = "Your visa must not be expired.";
    }
    if (needsDepartureDate(form) && !parseDate(form.departureDate))
      errors.departureDate = "Date of departure from the USA is required for B1/B2 visas.";
  },
  employment: (form, errors) => {
    requireField(form, errors, "employmentStatus", "Employment status");
    if (form.employmentStatus === "employed") {
      requireField(form, errors, "employmentSector", "Industry");
      requireField(form, errors, "employerName", "Employer name");
      requireField(form, errors, "employerAddress", "Employer address");
      requireField(form, errors, "employmentPosition", "Job title");
    }
  },
  financial: (form, errors) => {
    if (form.fundingSources.length === 0)
      errors.fundingSources = "Choose at least one funding source.";
    requireField(form, errors, "annualIncome", "Annual income");
    requireField(form, errors, "liquidNetWorth", "Liquid net worth");
    requireField(form, errors, "totalNetWorth", "Total net worth");
    const liquid = findRange(netWorthRanges, form.liquidNetWorth);
    const total = findRange(netWorthRanges, form.totalNetWorth);
    if (liquid && total && total.max && Number(liquid.min) >= Number(total.max))
      errors.liquidNetWorth = "Liquid net worth can't be more than total net worth.";
    requireField(form, errors, "stockExperience", "Stock experience");
    requireField(form, errors, "optionsExperience", "Options experience");
    requireField(form, errors, "investmentObjective", "Investment objective");
    requireField(form, errors, "timeHorizon", "Time horizon");
    requireField(form, errors, "liquidityNeeds", "Liquidity needs");
    requireField(form, errors, "riskTolerance", "Risk tolerance");
  },
  disclosures: (form, errors) => {
    if (form.isControlPerson) validateFirm(form, errors, "controlFirm");
    if (form.isAffiliated) validateFirm(form, errors, "affiliateFirm");
    if (form.familyExposed) {
      requireField(form, errors, "familyGivenName", "Family member's first name");
      requireField(form, errors, "familyFamilyName", "Family member's last name");
    }
  },
  "trusted-contact": (form, errors) => {
    if (!hasTrustedContact(form)) return;
    requireField(form, errors, "trustedGivenName", "First name");
    requireField(form, errors, "trustedFamilyName", "Last name");
    if (!form.trustedEmail.trim() && !form.trustedPhone.trim())
      errors.trustedEmail = "Add an email address or phone number.";
    if (form.trustedEmail.trim() && !isValidEmail(form.trustedEmail))
      errors.trustedEmail = "Enter a valid email address.";
    if (form.trustedPhone.trim() && !isValidPhone(form.trustedPhone))
      errors.trustedPhone = "Enter a valid phone number.";
  },
  review: (form, errors) => {
    if (!form.acceptCustomerAgreement)
      errors.acceptCustomerAgreement = "You must accept the Customer Agreement.";
    if (!form.acceptAccountAgreement)
      errors.acceptAccountAgreement = "You must accept the Account Agreement.";
    if (!form.certify) errors.certify = "You must certify that your information is correct.";
  },
};

export const validateStep = (stepId: StepId, form: OnboardingForm): FormErrors => {
  const errors: FormErrors = {};
  validators[stepId](form, errors);
  return errors;
};

/** Index of the first step with errors, so a final submit can jump back to it. */
export const firstInvalidStep = (form: OnboardingForm) =>
  steps.findIndex((step) => Object.keys(validateStep(step.id, form)).length > 0);

export const hasTrustedContact = (form: OnboardingForm) =>
  [form.trustedGivenName, form.trustedFamilyName, form.trustedEmail, form.trustedPhone].some(
    (value) => value.trim(),
  );

// ---------------------------------------------------------------------------
// Request mapping
// ---------------------------------------------------------------------------

const optional = (value: string) => (value.trim() ? value.trim() : undefined);

const firmContext = (
  form: OnboardingForm,
  prefix: FirmPrefix,
  contextType: "CONTROLLED_FIRM" | "AFFILIATE_FIRM",
): BrokerDisclosureContext => {
  const f = firmFields[prefix];
  return {
    context_type: contextType,
    company_name: form[f.name].trim(),
    company_street_address: form[f.street].trim(),
    company_city: form[f.city].trim(),
    company_state: optional(form[f.state]),
    company_country: form[f.country],
    company_compliance_email: form[f.email].trim(),
  };
};

/** Employment sector rules from Alpaca's Disclosures schema. */
const employmentSector = (form: OnboardingForm): BrokerEmploymentSector | undefined => {
  if (form.employmentStatus === "employed") return form.employmentSector || undefined;
  if (form.employmentStatus === "unemployed" || form.employmentStatus === "student")
    return "not_employed";
  if (form.employmentStatus === "retired") return "self_employed";
  return undefined;
};

/** @param ipAddress the signer's public IPv4 address, sent on every agreement. */
export const toAccountRequest = (form: OnboardingForm, ipAddress: string): CreateBrokerAccount => {
  const signedAt = new Date().toISOString();
  const signature = { signed_at: signedAt, ip_address: ipAddress };
  const income = findRange(incomeRanges, form.annualIncome);
  const liquid = findRange(netWorthRanges, form.liquidNetWorth);
  const total = findRange(netWorthRanges, form.totalNetWorth);
  const employed = form.employmentStatus === "employed";

  const context: BrokerDisclosureContext[] = [];
  if (form.isControlPerson) context.push(firmContext(form, "controlFirm", "CONTROLLED_FIRM"));
  if (form.isAffiliated) context.push(firmContext(form, "affiliateFirm", "AFFILIATE_FIRM"));
  if (form.familyExposed)
    context.push({
      context_type: "IMMEDIATE_FAMILY_EXPOSED",
      given_name: form.familyGivenName.trim(),
      family_name: form.familyFamilyName.trim(),
    });

  const agreements: BrokerAgreement[] = [
    { agreement: "customer_agreement", ...signature },
    { agreement: "account_agreement", ...signature },
  ];
  if (form.acceptMarginAgreement)
    agreements.push({ agreement: "margin_agreement", ...signature });

  const taxId =
    form.taxIdType === "NOT_SPECIFIED"
      ? undefined
      : isUsTaxResident(form)
        ? formatUsTaxId(form.taxId)
        : optional(form.taxId);

  return {
    account_type: "trading",
    enabled_assets: ["us_equity"],
    contact: {
      email_address: form.email.trim(),
      phone_number: normalizePhone(form.phone),
      street_address: [form.street1, form.street2].map((line) => line.trim()).filter(Boolean),
      unit: optional(form.unit),
      city: form.city.trim(),
      state: optional(form.state),
      postal_code: optional(form.postalCode),
      country: form.country,
    },
    identity: {
      given_name: form.givenName.trim(),
      middle_name: optional(form.middleName),
      family_name: form.familyName.trim(),
      date_of_birth: form.dateOfBirth,
      tax_id: taxId,
      tax_id_type: form.taxIdType || undefined,
      country_of_citizenship: form.citizenship,
      country_of_birth: form.birthCountry,
      country_of_tax_residence: form.taxResidence,
      funding_source: form.fundingSources,
      annual_income_min: income?.min,
      annual_income_max: income?.max,
      liquid_net_worth_min: liquid?.min,
      liquid_net_worth_max: liquid?.max,
      total_net_worth_min: total?.min,
      total_net_worth_max: total?.max,
      marital_status: form.maritalStatus || undefined,
      number_of_dependents: Number(form.dependents),
      ...(needsResidencyStatus(form)
        ? { permanent_resident: form.permanentResident === "yes" }
        : {}),
      ...(needsVisa(form)
        ? {
            visa_type: form.visaType,
            visa_expiration_date: form.visaExpiration,
            date_of_departure_from_usa: needsDepartureDate(form) ? form.departureDate : undefined,
          }
        : {}),
      investment_experience_with_stocks: form.stockExperience || undefined,
      investment_experience_with_options: form.optionsExperience || undefined,
    },
    disclosures: {
      is_control_person: form.isControlPerson,
      is_affiliated_exchange_or_finra: form.isAffiliated,
      is_politically_exposed: form.isPoliticallyExposed,
      immediate_family_exposed: form.familyExposed,
      context: context.length ? context : undefined,
      employment_status: form.employmentStatus || undefined,
      employment_sector: employmentSector(form),
      employer_name: employed ? form.employerName.trim() : undefined,
      employer_address: employed ? form.employerAddress.trim() : undefined,
      employment_position: employed ? form.employmentPosition.trim() : undefined,
    },
    agreements,
    trusted_contact: hasTrustedContact(form)
      ? {
          given_name: form.trustedGivenName.trim(),
          family_name: form.trustedFamilyName.trim(),
          email_address: optional(form.trustedEmail),
          phone_number: form.trustedPhone.trim() ? normalizePhone(form.trustedPhone) : undefined,
        }
      : undefined,
    investment_objective: form.investmentObjective || undefined,
    investment_time_horizon: form.timeHorizon || undefined,
    liquidity_needs: form.liquidityNeeds || undefined,
    risk_tolerance: form.riskTolerance || undefined,
  };
};

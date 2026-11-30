export type Option<T extends string = string> = { value: T; label: string };

const toOptions = (data: string): Option[] =>
  data
    .trim()
    .split("|")
    .map((entry) => {
      const [value, label] = entry.split(":");
      return { value: value.trim(), label: label.trim() };
    });

/** ISO 3166-1 alpha-3 codes, which Alpaca uses for every country field. */
export const countries: Option[] = toOptions(`
USA:United States|AFG:Afghanistan|ALB:Albania|DZA:Algeria|ASM:American Samoa|AND:Andorra|AGO:Angola|AIA:Anguilla|
ATG:Antigua and Barbuda|ARG:Argentina|ARM:Armenia|ABW:Aruba|AUS:Australia|AUT:Austria|AZE:Azerbaijan|BHS:Bahamas|
BHR:Bahrain|BGD:Bangladesh|BRB:Barbados|BLR:Belarus|BEL:Belgium|BLZ:Belize|BEN:Benin|BMU:Bermuda|BTN:Bhutan|
BOL:Bolivia|BIH:Bosnia and Herzegovina|BWA:Botswana|BRA:Brazil|VGB:British Virgin Islands|BRN:Brunei|BGR:Bulgaria|
BFA:Burkina Faso|BDI:Burundi|CPV:Cabo Verde|KHM:Cambodia|CMR:Cameroon|CAN:Canada|CYM:Cayman Islands|
CAF:Central African Republic|TCD:Chad|CHL:Chile|CHN:China|COL:Colombia|COM:Comoros|COG:Congo|
COD:Congo (Democratic Republic)|COK:Cook Islands|CRI:Costa Rica|CIV:Côte d'Ivoire|HRV:Croatia|CUB:Cuba|CUW:Curaçao|
CYP:Cyprus|CZE:Czechia|DNK:Denmark|DJI:Djibouti|DMA:Dominica|DOM:Dominican Republic|ECU:Ecuador|EGY:Egypt|
SLV:El Salvador|GNQ:Equatorial Guinea|ERI:Eritrea|EST:Estonia|SWZ:Eswatini|ETH:Ethiopia|FJI:Fiji|FIN:Finland|
FRA:France|GAB:Gabon|GMB:Gambia|GEO:Georgia|DEU:Germany|GHA:Ghana|GIB:Gibraltar|GRC:Greece|GRL:Greenland|
GRD:Grenada|GUM:Guam|GTM:Guatemala|GGY:Guernsey|GIN:Guinea|GNB:Guinea-Bissau|GUY:Guyana|HTI:Haiti|HND:Honduras|
HKG:Hong Kong|HUN:Hungary|ISL:Iceland|IND:India|IDN:Indonesia|IRN:Iran|IRQ:Iraq|IRL:Ireland|IMN:Isle of Man|
ISR:Israel|ITA:Italy|JAM:Jamaica|JPN:Japan|JEY:Jersey|JOR:Jordan|KAZ:Kazakhstan|KEN:Kenya|KIR:Kiribati|
PRK:Korea (North)|KOR:Korea (South)|XXK:Kosovo|KWT:Kuwait|KGZ:Kyrgyzstan|LAO:Laos|LVA:Latvia|LBN:Lebanon|
LSO:Lesotho|LBR:Liberia|LBY:Libya|LIE:Liechtenstein|LTU:Lithuania|LUX:Luxembourg|MAC:Macao|MDG:Madagascar|
MWI:Malawi|MYS:Malaysia|MDV:Maldives|MLI:Mali|MLT:Malta|MHL:Marshall Islands|MRT:Mauritania|MUS:Mauritius|
MEX:Mexico|FSM:Micronesia|MDA:Moldova|MCO:Monaco|MNG:Mongolia|MNE:Montenegro|MSR:Montserrat|MAR:Morocco|
MOZ:Mozambique|MMR:Myanmar|NAM:Namibia|NRU:Nauru|NPL:Nepal|NLD:Netherlands|NZL:New Zealand|NIC:Nicaragua|
NER:Niger|NGA:Nigeria|MKD:North Macedonia|MNP:Northern Mariana Islands|NOR:Norway|OMN:Oman|PAK:Pakistan|PLW:Palau|
PSE:Palestine|PAN:Panama|PNG:Papua New Guinea|PRY:Paraguay|PER:Peru|PHL:Philippines|POL:Poland|PRT:Portugal|
PRI:Puerto Rico|QAT:Qatar|ROU:Romania|RUS:Russia|RWA:Rwanda|KNA:Saint Kitts and Nevis|LCA:Saint Lucia|
VCT:Saint Vincent and the Grenadines|WSM:Samoa|SMR:San Marino|STP:Sao Tome and Principe|SAU:Saudi Arabia|
SEN:Senegal|SRB:Serbia|SYC:Seychelles|SLE:Sierra Leone|SGP:Singapore|SXM:Sint Maarten|SVK:Slovakia|SVN:Slovenia|
SLB:Solomon Islands|SOM:Somalia|ZAF:South Africa|SSD:South Sudan|ESP:Spain|LKA:Sri Lanka|SDN:Sudan|SUR:Suriname|
SWE:Sweden|CHE:Switzerland|SYR:Syria|TWN:Taiwan|TJK:Tajikistan|TZA:Tanzania|THA:Thailand|TLS:Timor-Leste|TGO:Togo|
TON:Tonga|TTO:Trinidad and Tobago|TUN:Tunisia|TUR:Türkiye|TKM:Turkmenistan|TCA:Turks and Caicos Islands|
TUV:Tuvalu|UGA:Uganda|UKR:Ukraine|ARE:United Arab Emirates|GBR:United Kingdom|URY:Uruguay|
VIR:U.S. Virgin Islands|UZB:Uzbekistan|VUT:Vanuatu|VAT:Vatican City|VEN:Venezuela|VNM:Vietnam|YEM:Yemen|
ZMB:Zambia|ZWE:Zimbabwe
`.replace(/\n/g, ""));

export const usStates: Option[] = toOptions(`
AL:Alabama|AK:Alaska|AZ:Arizona|AR:Arkansas|CA:California|CO:Colorado|CT:Connecticut|DE:Delaware|
DC:District of Columbia|FL:Florida|GA:Georgia|HI:Hawaii|ID:Idaho|IL:Illinois|IN:Indiana|IA:Iowa|KS:Kansas|
KY:Kentucky|LA:Louisiana|ME:Maine|MD:Maryland|MA:Massachusetts|MI:Michigan|MN:Minnesota|MS:Mississippi|
MO:Missouri|MT:Montana|NE:Nebraska|NV:Nevada|NH:New Hampshire|NJ:New Jersey|NM:New Mexico|NY:New York|
NC:North Carolina|ND:North Dakota|OH:Ohio|OK:Oklahoma|OR:Oregon|PA:Pennsylvania|RI:Rhode Island|
SC:South Carolina|SD:South Dakota|TN:Tennessee|TX:Texas|UT:Utah|VT:Vermont|VA:Virginia|WA:Washington|
WV:West Virginia|WI:Wisconsin|WY:Wyoming|AS:American Samoa|GU:Guam|MP:Northern Mariana Islands|PR:Puerto Rico|
VI:U.S. Virgin Islands
`.replace(/\n/g, ""));

export const countryName = (code: string) =>
  countries.find((country) => country.value === code)?.label ?? code;

/** Decimal-string ranges for the identity *_min / *_max fields. */
export type MoneyRange = { value: string; label: string; min: string; max?: string };

export const incomeRanges: MoneyRange[] = [
  { value: "0-25000", label: "Under $25,000", min: "0", max: "25000" },
  { value: "25000-50000", label: "$25,000 – $50,000", min: "25000", max: "50000" },
  { value: "50000-100000", label: "$50,000 – $100,000", min: "50000", max: "100000" },
  { value: "100000-200000", label: "$100,000 – $200,000", min: "100000", max: "200000" },
  { value: "200000-500000", label: "$200,000 – $500,000", min: "200000", max: "500000" },
  { value: "500000-1000000", label: "$500,000 – $1,000,000", min: "500000", max: "1000000" },
  { value: "1000000+", label: "Over $1,000,000", min: "1000000" },
];

export const netWorthRanges: MoneyRange[] = [
  { value: "0-20000", label: "Under $20,000", min: "0", max: "20000" },
  { value: "20000-50000", label: "$20,000 – $50,000", min: "20000", max: "50000" },
  { value: "50000-100000", label: "$50,000 – $100,000", min: "50000", max: "100000" },
  { value: "100000-500000", label: "$100,000 – $500,000", min: "100000", max: "500000" },
  { value: "500000-1000000", label: "$500,000 – $1,000,000", min: "500000", max: "1000000" },
  { value: "1000000-5000000", label: "$1,000,000 – $5,000,000", min: "1000000", max: "5000000" },
  { value: "5000000+", label: "Over $5,000,000", min: "5000000" },
];

export const findRange = (ranges: MoneyRange[], value: string) =>
  ranges.find((range) => range.value === value);

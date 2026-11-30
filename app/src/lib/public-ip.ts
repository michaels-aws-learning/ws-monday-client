// Alpaca requires the signer's IPv4 address on every agreement
// (agreements[].ip_address). A browser can't see its own public IP, so it is
// looked up from an IPv4-only echo service. Override with VITE_PUBLIC_IP_URL;
// the endpoint must return either plain text or JSON like { "ip": "1.2.3.4" }.
const PUBLIC_IP_URL =
  import.meta.env.VITE_PUBLIC_IP_URL || "https://api.ipify.org?format=json";

const IPV4 =
  /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;

export const isIpv4 = (value: string) => IPV4.test(value);

let cached: Promise<string> | undefined;

const lookup = async (): Promise<string> => {
  const response = await fetch(PUBLIC_IP_URL, {
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`IP lookup failed (${response.status}).`);

  const text = (await response.text()).trim();
  let ip = text;
  try {
    const json: unknown = JSON.parse(text);
    if (json && typeof json === "object" && "ip" in json && typeof json.ip === "string")
      ip = json.ip.trim();
  } catch {
    // Plain-text response.
  }

  if (!isIpv4(ip)) throw new Error("IP lookup did not return an IPv4 address.");
  return ip;
};

/** The client's public IPv4 address. Successful lookups are cached; failures retry. */
export const getPublicIpv4 = () => {
  cached ??= lookup().catch((error: unknown) => {
    cached = undefined;
    throw error;
  });
  return cached;
};

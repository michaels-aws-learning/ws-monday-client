// Custom claims added to the Auth0 tokens by a Post Login Action, e.g.
//   "https://wsmonday.com/alpaca_account_id": null,
//   "https://wsmonday.com/account_setup_required": true
const CLAIM_NAMESPACE = (
  import.meta.env.VITE_AUTH0_CLAIM_NAMESPACE || "https://wsmonday.com"
).replace(/\/+$/, "");

export const ALPACA_ACCOUNT_ID_CLAIM = `${CLAIM_NAMESPACE}/alpaca_account_id`;
export const ACCOUNT_SETUP_REQUIRED_CLAIM = `${CLAIM_NAMESPACE}/account_setup_required`;

export type TokenClaims = Record<string, unknown>;

export interface AccountClaims {
  /** Alpaca broker account ID; undefined until onboarding creates the account. */
  accountId?: string;
  /** True when the user must complete onboarding before using the app. */
  setupRequired: boolean;
}

export const hasAccountClaims = (claims?: TokenClaims) =>
  !!claims &&
  (ALPACA_ACCOUNT_ID_CLAIM in claims || ACCOUNT_SETUP_REQUIRED_CLAIM in claims);

export const readAccountClaims = (claims?: TokenClaims): AccountClaims => {
  const accountId = claims?.[ALPACA_ACCOUNT_ID_CLAIM];
  return {
    accountId: typeof accountId === "string" && accountId ? accountId : undefined,
    setupRequired: claims?.[ACCOUNT_SETUP_REQUIRED_CLAIM] === true,
  };
};

/** Reads a JWT's payload without verifying it (the API verifies tokens). */
export const decodeJwtPayload = (token: string): TokenClaims | undefined => {
  try {
    const payload = token.split(".")[1];
    if (!payload) return undefined;
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const json = new TextDecoder().decode(
      Uint8Array.from(atob(padded), (char) => char.charCodeAt(0)),
    );
    const claims: unknown = JSON.parse(json);
    return claims && typeof claims === "object" ? (claims as TokenClaims) : undefined;
  } catch {
    return undefined;
  }
};

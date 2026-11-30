import { createContext, useContext } from "react";
import type { AccountClaims } from "../lib/onboarding";

export interface AccountClaimsContextValue extends AccountClaims {
  /** True until the first token has been read. */
  isLoading: boolean;
  /** Re-issues the tokens (bypassing the cache) and re-reads the claims. */
  refresh: () => Promise<AccountClaims>;
}

export const AccountClaimsContext = createContext<AccountClaimsContextValue | undefined>(
  undefined,
);

export const useAccountClaims = () => {
  const value = useContext(AccountClaimsContext);
  if (!value) throw new Error("useAccountClaims must be used inside <AccountClaimsProvider>.");
  return value;
};

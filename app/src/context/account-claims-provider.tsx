import { useAuth0 } from "@auth0/auth0-react";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  decodeJwtPayload,
  hasAccountClaims,
  readAccountClaims,
  type TokenClaims,
} from "../lib/onboarding";
import { AccountClaimsContext, type AccountClaimsContextValue } from "./account-claims-context";

const audience = import.meta.env.VITE_AUDIENCE;

type TokenRead = { claims?: TokenClaims };

/**
 * Exposes the account claims from the token returned by /oauth/token.
 * Reads the API access token first and falls back to the ID token claims
 * (useAuth0().user), so the Action can set them on either token.
 */
export const AccountClaimsProvider = ({ children }: { children: ReactNode }) => {
  const { isAuthenticated, isLoading: isLoadingAuth, user, getAccessTokenSilently } = useAuth0();
  // undefined = not read yet; { claims: undefined } = read, but no usable token.
  const [tokenRead, setTokenRead] = useState<TokenRead>();

  const readAccessTokenClaims = useCallback(
    async (cacheMode: "on" | "off"): Promise<TokenRead> => {
      try {
        const token: string | undefined = await getAccessTokenSilently({
          cacheMode,
          authorizationParams: { audience },
        });
        return { claims: token ? decodeJwtPayload(token) : undefined };
      } catch {
        // App's access token provider handles consent/login redirects.
        return { claims: undefined };
      }
    },
    [getAccessTokenSilently],
  );

  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    readAccessTokenClaims("on").then((result) => {
      if (!cancelled) setTokenRead(result);
    });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, readAccessTokenClaims]);

  const pickClaims = useCallback(
    (fromAccessToken?: TokenClaims) =>
      readAccountClaims(
        hasAccountClaims(fromAccessToken) ? fromAccessToken : (user as TokenClaims | undefined),
      ),
    [user],
  );

  const refresh = useCallback(async () => {
    const result = await readAccessTokenClaims("off");
    setTokenRead(result);
    return pickClaims(result.claims);
  }, [pickClaims, readAccessTokenClaims]);

  const value = useMemo<AccountClaimsContextValue>(
    () => ({
      ...pickClaims(tokenRead?.claims),
      isLoading: isLoadingAuth || (isAuthenticated && !tokenRead),
      refresh,
    }),
    [tokenRead, isAuthenticated, isLoadingAuth, pickClaims, refresh],
  );

  return <AccountClaimsContext.Provider value={value}>{children}</AccountClaimsContext.Provider>;
};

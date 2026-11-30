import "./App.css";
import { MarketTicker } from "./components/layout/market-ticker";
import { ThemeProvider } from "./context/theme-provider";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Routing } from "./routing/routing";
import { useAuth0 } from "@auth0/auth0-react";
import NotAuthenticated from "./pages/no-auth/not-authenticated";
import { Layout } from "./components/layout/layout";
import { PreviousNavigationProvider } from "./components/previous/previous-navigation";
import { setAccessTokenProvider } from "./redux/api/base-service";
import { useAccountClaims } from "./context/account-claims-context";
import Onboarding from "./pages/onboarding/onboarding";

const CONSENT_REDIRECT_KEY = "auth0-consent-redirect";
const INTERACTIVE_ERRORS = new Set([
  "consent_required",
  "login_required",
  "interaction_required",
  // Session was created without a refresh token (e.g. before offline_access
  // was enabled); a fresh login issues one.
  "missing_refresh_token",
]);

function App() {
  const {
    isLoading,
    isAuthenticated,
    logout,
    user,
    getAccessTokenSilently,
    loginWithRedirect,
  } = useAuth0();
  const { setupRequired, isLoading: isLoadingClaims } = useAccountClaims();

  setAccessTokenProvider(async (audience = import.meta.env.VITE_AUDIENCE) => {
    const authorizationParams = { audience };
    try {
      const token = await getAccessTokenSilently({ authorizationParams });
      sessionStorage.removeItem(CONSENT_REDIRECT_KEY);
      return token;
    } catch (error) {
      // Silent auth can't show the consent/login screen; do it interactively,
      // but only once per session to avoid a redirect loop.
      const code = (error as { error?: string })?.error;
      if (
        code &&
        INTERACTIVE_ERRORS.has(code) &&
        !sessionStorage.getItem(CONSENT_REDIRECT_KEY)
      ) {
        sessionStorage.setItem(CONSENT_REDIRECT_KEY, "1");
        await loginWithRedirect({
          authorizationParams,
          appState: { returnTo: window.location.pathname },
        });
      }
      throw error;
    }
  });

  if (isLoading)
    return <div className="auth-loading">Loading your workspace...</div>;
  if (!isAuthenticated) return <NotAuthenticated />;
  if (isLoadingClaims)
    return <div className="auth-loading">Loading your workspace...</div>;

  // https://wsmonday.com/account_setup_required === true: the only page is onboarding.
  if (setupRequired)
    return (
      <ThemeProvider defaultTheme="system" storageKey="ws-monday-ui-theme">
        <BrowserRouter>
          <Routes>
            <Route path="/onboarding" element={<Onboarding />} />
            <Route path="*" element={<Navigate to="/onboarding" replace />} />
          </Routes>
        </BrowserRouter>
      </ThemeProvider>
    );

  return (
    <ThemeProvider defaultTheme="system" storageKey="ws-monday-ui-theme">
      <BrowserRouter>
        <MarketTicker />
        <PreviousNavigationProvider>
          <Layout
            user={user}
            onLogout={() =>
              logout({ logoutParams: { returnTo: window.location.origin } })
            }
          >
            <Routing />
          </Layout>
        </PreviousNavigationProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import { Auth0Provider } from "@auth0/auth0-react";
import { store } from "./redux/store.ts";
import { Provider } from "react-redux";
import { AccountClaimsProvider } from "./context/account-claims-provider.tsx";
import { Toaster } from "./components/ui/toast.tsx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Provider store={store}>
      <Auth0Provider
        domain={import.meta.env.VITE_AUTH0_DOMAIN}
        clientId={import.meta.env.VITE_AUTH0_CLIENT_ID}
        // Persist tokens across reloads and renew them with a refresh token
        // instead of the hidden-iframe flow, which on localhost (and in
        // browsers that block third-party cookies) always fails with
        // consent_required / login_required and forces a redirect.
        cacheLocation="localstorage"
        useRefreshTokens
        useRefreshTokensFallback={false}
        authorizationParams={{
          redirect_uri: window.location.origin,
          audience: import.meta.env.VITE_AUDIENCE,
        }}
      >
        <AccountClaimsProvider>
          <Toaster>
            <App />
          </Toaster>
        </AccountClaimsProvider>
      </Auth0Provider>
    </Provider>
  </StrictMode>
);
# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

## Broker API configuration

The client uses the broker API with an Auth0 bearer token. Set `VITE_API_BASE_URL`
to the broker service root URL and `VITE_AUDIENCE` to the Auth0 API audience in
`app/.env.local`. The deployment workflow reads these values from GitHub
repository variables with the same names.

## Market data API configuration

Prices, charts, movers, news and logos come from the market data API
(`market-data-api.openapi.json`), which proxies the Alpaca Market Data API.

| Variable | Required | Purpose |
| --- | --- | --- |
| `VITE_MARKET_DATA_API_BASE_URL` | Yes | Service root URL, e.g. `https://localhost:59035` locally or the API Gateway stage URL. |
| `VITE_MARKET_DATA_AUDIENCE` | No | Auth0 audience for the market data API. Defaults to `VITE_AUDIENCE`. |
| `VITE_MARKET_DATA_FEED` | No | Stock feed (`iex`, `sip`, `delayed_sip`, ...). Free Alpaca plans need `iex` for recent data. |

Set these in `app/.env.local`, and as GitHub repository variables for the
deployment workflow. The RTK Query slice lives in
`src/redux/api/market-data-api.ts`.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```

You can also install [eslint-plugin-react-x](https://npmx.dev/package/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://npmx.dev/package/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```
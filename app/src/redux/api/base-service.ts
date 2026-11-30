import { fetchBaseQuery, type BaseQueryFn, type FetchArgs, type FetchBaseQueryError } from "@reduxjs/toolkit/query";

/** Returns an access token for the given Auth0 API audience. */
type AccessTokenProvider = (audience?: string) => Promise<string | undefined>;

let accessTokenProvider: AccessTokenProvider | undefined;

export const setAccessTokenProvider = (provider: AccessTokenProvider) => {
  accessTokenProvider = provider;
};

const configurationError = (error: string): FetchBaseQueryError => ({
  status: "CUSTOM_ERROR",
  error,
});

const toHeaders = (source: FetchArgs["headers"]): Headers => {
  const headers = new Headers();
  if (source instanceof Headers) {
    source.forEach((value, name) => headers.set(name, value));
  } else if (Array.isArray(source)) {
    for (const [name, value] of source) {
      if (name && value) headers.set(name, value);
    }
  } else if (source) {
    Object.entries(source).forEach(([name, value]) => {
      if (typeof value === "string") headers.set(name, value);
    });
  }
  return headers;
};

type AuthenticatedBaseQueryOptions = {
  /** Service root URL, e.g. from `import.meta.env.VITE_API_BASE_URL`. */
  baseUrl: string | undefined;
  /** Name of the env var that sets `baseUrl`, used in error messages. */
  baseUrlEnvName: string;
  /** Auth0 API audience the token must be issued for. */
  audience?: string;
};

/**
 * Creates an RTK Query base query that attaches an Auth0 bearer token for the
 * given audience to every request.
 */
export const createAuthenticatedBaseQuery = ({
  baseUrl: rawBaseUrl,
  baseUrlEnvName,
  audience,
}: AuthenticatedBaseQueryOptions): BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> => {
  const baseUrl = rawBaseUrl?.replace(/\/+$/, "");
  const rawBaseQuery = fetchBaseQuery({ baseUrl: baseUrl ? `${baseUrl}/` : "" });

  return async (args, api, extraOptions) => {
    if (!baseUrl) {
      return { error: configurationError(`${baseUrlEnvName} is not configured.`) };
    }
    if (!accessTokenProvider) {
      return {
        error: configurationError("The API access token provider is not configured."),
      };
    }

    let token: string | undefined;
    try {
      token = await accessTokenProvider(audience);
    } catch (error) {
      return {
        error: configurationError(
          error instanceof Error
            ? `Unable to get an API access token: ${error.message}`
            : "Unable to get an API access token.",
        ),
      };
    }

    if (!token) {
      return { error: configurationError("The API access token is empty.") };
    }

    const request: FetchArgs = typeof args === "string" ? { url: args } : { ...args };
    const headers = toHeaders(request.headers);
    headers.set("Authorization", `Bearer ${token}`);

    return rawBaseQuery({ ...request, headers }, api, extraOptions);
  };
};

const baseService = createAuthenticatedBaseQuery({
  baseUrl: import.meta.env.VITE_API_BASE_URL,
  baseUrlEnvName: "VITE_API_BASE_URL",
  audience: import.meta.env.VITE_AUDIENCE,
});

export default baseService;

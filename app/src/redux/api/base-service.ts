import { fetchBaseQuery, type BaseQueryFn, type FetchArgs, type FetchBaseQueryError } from "@reduxjs/toolkit/query";

type AccessTokenProvider = () => Promise<string | undefined>;

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, "");
const rawBaseQuery = fetchBaseQuery({
  baseUrl: apiBaseUrl ? `${apiBaseUrl}/` : "",
});

let accessTokenProvider: AccessTokenProvider | undefined;

export const setAccessTokenProvider = (provider: AccessTokenProvider) => {
  accessTokenProvider = provider;
};

const configurationError = (error: string): FetchBaseQueryError => ({
  status: "CUSTOM_ERROR",
  error,
});

const baseService: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  if (!apiBaseUrl) {
    return {
      error: configurationError("VITE_API_BASE_URL is not configured."),
    };
  }

  console.log("accessTokenProvider", accessTokenProvider);

  if (!accessTokenProvider) {
    return {
      error: configurationError("The API access token provider is not configured."),
    };
  }

  let token: string | undefined;
  try {
    token = await accessTokenProvider();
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
    return {
      error: configurationError("The API access token is empty."),
    };
  }

  const request: FetchArgs =
    typeof args === "string" ? { url: args } : { ...args };
  const headers = new Headers();
  if (request.headers instanceof Headers) {
    request.headers.forEach((value, name) => headers.set(name, value));
  } else if (Array.isArray(request.headers)) {
    for (const pair of request.headers) {
      const name = pair[0];
      const value = pair[1];
      if (name && value) headers.set(name, value);
    }
  } else if (request.headers) {
    Object.entries(request.headers).forEach(([name, value]) => {
      if (typeof value === "string") headers.set(name, value);
    });
  }
  headers.set("Authorization", `Bearer ${token}`);

  return rawBaseQuery({ ...request, headers }, api, extraOptions);
};

export default baseService;

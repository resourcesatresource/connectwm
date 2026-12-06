const DEFAULT_API_BASE_URL = "https://node-api-3m9u.onrender.com/api/";

/**
 * Resolves and normalizes the backend API base URL from `REACT_APP_API_BASE_URL`
 * (or the default production URL), stripping trailing slashes so endpoint paths
 * join without double slashes.
 */
export const getApiBaseUrl = (
  envValue: string | undefined = process.env.REACT_APP_API_BASE_URL,
): string => {
  const raw = envValue?.trim() || DEFAULT_API_BASE_URL;
  return raw.replace(/\/+$/, "");
};

/**
 * Builds the backend endpoint map from the resolved base URL.
 */
export const createApiConfig = (baseUrl?: string) => {
  const normalizedBase = getApiBaseUrl(baseUrl);

  return {
    BE: {
      BASE: normalizedBase,
      CUSTOMERS: `${normalizedBase}/customers`,
      USERS: `${normalizedBase}/users`,
      AUTH: `${normalizedBase}/auth`,
      VERIFY_TOKEN: `${normalizedBase}/auth/verify-token`,
      REQUEST_RESET_PASSWORD: `${normalizedBase}/auth/request-reset-password`,
      RESET_PASSWORD: `${normalizedBase}/auth/reset-password`,
      CHANGE_PASSWORD: `${normalizedBase}/users/change-password`,
      ME: `${normalizedBase}/users/me`,
    },
  };
};

export const API = createApiConfig();


import { API, createApiConfig, getApiBaseUrl } from "./index";

describe("API configuration", () => {
  const originalEnv = process.env.REACT_APP_API_BASE_URL;

  afterEach(() => {
    if (originalEnv === undefined) {
      delete process.env.REACT_APP_API_BASE_URL;
    } else {
      process.env.REACT_APP_API_BASE_URL = originalEnv;
    }
  });

  test("falls back to the default Render API URL and strips trailing slash", () => {
    delete process.env.REACT_APP_API_BASE_URL;

    expect(getApiBaseUrl()).toBe("https://node-api-3m9u.onrender.com/api");

    const config = createApiConfig();
    expect(config.BE).toEqual({
      BASE: "https://node-api-3m9u.onrender.com/api",
      CUSTOMERS: "https://node-api-3m9u.onrender.com/api/customers",
      USERS: "https://node-api-3m9u.onrender.com/api/users",
      AUTH: "https://node-api-3m9u.onrender.com/api/auth",
      VERIFY_TOKEN: "https://node-api-3m9u.onrender.com/api/auth/verify-token",
      REQUEST_RESET_PASSWORD:
        "https://node-api-3m9u.onrender.com/api/auth/request-reset-password",
      RESET_PASSWORD:
        "https://node-api-3m9u.onrender.com/api/auth/reset-password",
      CHANGE_PASSWORD:
        "https://node-api-3m9u.onrender.com/api/users/change-password",
      ME: "https://node-api-3m9u.onrender.com/api/users/me",
    });
  });

  test("normalizes trailing slashes and whitespace from REACT_APP_API_BASE_URL", () => {
    process.env.REACT_APP_API_BASE_URL =
      "  https://node-api-3m9u.onrender.com/api///  ";

    expect(getApiBaseUrl()).toBe("https://node-api-3m9u.onrender.com/api");

    const config = createApiConfig();
    expect(config.BE.AUTH).toBe("https://node-api-3m9u.onrender.com/api/auth");
    expect(config.BE.CUSTOMERS).toBe(
      "https://node-api-3m9u.onrender.com/api/customers",
    );
  });

  test("supports overriding REACT_APP_API_BASE_URL for local development", () => {
    process.env.REACT_APP_API_BASE_URL = "http://localhost:3000/api/";

    const config = createApiConfig();
    expect(config.BE).toEqual({
      BASE: "http://localhost:3000/api",
      CUSTOMERS: "http://localhost:3000/api/customers",
      USERS: "http://localhost:3000/api/users",
      AUTH: "http://localhost:3000/api/auth",
      VERIFY_TOKEN: "http://localhost:3000/api/auth/verify-token",
      REQUEST_RESET_PASSWORD:
        "http://localhost:3000/api/auth/request-reset-password",
      RESET_PASSWORD: "http://localhost:3000/api/auth/reset-password",
      CHANGE_PASSWORD: "http://localhost:3000/api/users/change-password",
      ME: "http://localhost:3000/api/users/me",
    });
  });

  test("exports initialized API object with expected endpoint keys", () => {
    expect(API.BE.BASE).toMatch(/^https?:\/\/.+\/api$/);
    expect(API.BE.CUSTOMERS).toBe(`${API.BE.BASE}/customers`);
    expect(API.BE.USERS).toBe(`${API.BE.BASE}/users`);
    expect(API.BE.AUTH).toBe(`${API.BE.BASE}/auth`);
    expect(API.BE.VERIFY_TOKEN).toBe(`${API.BE.BASE}/auth/verify-token`);
    expect(API.BE.REQUEST_RESET_PASSWORD).toBe(
      `${API.BE.BASE}/auth/request-reset-password`,
    );
    expect(API.BE.RESET_PASSWORD).toBe(`${API.BE.BASE}/auth/reset-password`);
    expect(API.BE.CHANGE_PASSWORD).toBe(
      `${API.BE.BASE}/users/change-password`,
    );
    expect(API.BE.ME).toBe(`${API.BE.BASE}/users/me`);
  });
});

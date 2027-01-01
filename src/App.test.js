import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import App from "./App";

beforeEach(() => {
  jest.spyOn(window, "scrollTo").mockImplementation(() => {});
  window.history.replaceState({}, "", "/u/507f1f77bcf86cd799439011");
  global.fetch = jest.fn(() =>
    Promise.resolve({
      ok: true,
      json: () => Promise.resolve([{ connections: [] }]),
    }),
  );
});

afterEach(() => {
  jest.restoreAllMocks();
  localStorage.clear();
});

test("renders the home page container", async () => {
  const { container } = render(<App />);

  expect(container.querySelector(".App")).toBeInTheDocument();
  await waitFor(() => {
    expect(screen.getByText(/digital profile/i)).toBeInTheDocument();
    expect(screen.getByText(/social links/i)).toBeInTheDocument();
    expect(global.fetch).toHaveBeenCalled();
  });
});

test("shows an error state when the profile request fails", async () => {
  global.fetch = jest.fn(() => Promise.resolve({ ok: false }));

  render(<App />);

  expect(screen.getByText(/loading profile/i)).toBeInTheDocument();

  await waitFor(() => {
    expect(
      screen.getByText(/unable to load social links/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /try again/i }),
    ).toBeInTheDocument();
  });
});

function pendingSession() {
  localStorage.setItem("connectwm-token", "old");
  const publicFetch = global.fetch;
  global.fetch = jest.fn((url, options) =>
    url.endsWith("/auth/verify-token")
      ? Promise.resolve({
          ok: true,
          json: async () => ({
            status: "OK",
            verificationRequired: true,
            user: { email: "old@example.com" },
          }),
        })
      : publicFetch(url, options),
  );
}

test("pending verification leaves public profiles visible", async () => {
  pendingSession();
  await act(async () => {
    render(<App />);
  });
  expect(await screen.findByText(/digital profile/i)).toBeInTheDocument();
  expect(screen.queryByText("Verify your email")).toBeNull();
});

test("pending verification allows password recovery", async () => {
  pendingSession();
  window.history.replaceState({}, "", "/forgot-password");
  await act(async () => {
    render(<App />);
  });
  expect(
    await screen.findByText("Recover a previous account"),
  ).toBeInTheDocument();
});

test("a stale 401 cannot erase the session rotated by another tab", async () => {
  pendingSession();
  window.history.replaceState({}, "", "/dashboard");
  await act(async () => {
    render(<App />);
  });
  expect(await screen.findByText("Verify your email")).toBeInTheDocument();
  let finish;
  global.fetch.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  fireEvent(window, new Event("focus"));
  localStorage.setItem("connectwm-token", "new");
  await act(async () => finish({ status: 401 }));
  expect(localStorage.getItem("connectwm-token")).toBe("new");
  await act(async () => {
    fireEvent(window, new StorageEvent("storage", { key: "connectwm-token" }));
  });
  await waitFor(() =>
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining("/auth/verify-token"),
      expect.objectContaining({ body: JSON.stringify({ token: "new" }) }),
    ),
  );
  expect(await screen.findByText("Verify your email")).toBeInTheDocument();
});

import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";

import Login from "./Login";
import ForgotPassword from "./ForgotPassword";
import ResetPassword from "./ResetPassword";
import { API } from "../configs";

jest.mock("../context/AuthContext", () => ({
  useAuth: () => ({
    isAuthenticated: false,
    login: jest.fn(),
    logout: jest.fn(),
  }),
}));

jest.mock("../context/ProfileContext", () => ({
  useProfile: () => ({
    userProfile: null,
    isLoading: false,
    refreshProfile: jest.fn(),
  }),
}));

jest.mock("sonner", () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
  },
}));

const LocationDisplay = () => {
  const location = useLocation();
  return (
    <output data-testid="location">
      {location.pathname + location.search}
    </output>
  );
};

function renderWithRoutes(initialPath: string) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <LocationDisplay />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
      </Routes>
    </MemoryRouter>
  );
}

afterEach(() => {
  jest.restoreAllMocks();
});

describe("Password reset flow", () => {
  test("Login renders a Forgot password? link to /forgot-password", () => {
    renderWithRoutes("/login");

    const link = screen.getByRole("link", { name: /forgot password\?/i });
    expect(link).toHaveAttribute("href", "/forgot-password");
  });

  test("ForgotPassword validates email, sends client=connectwm, and handles success and error states", async () => {
    const fetchMock = jest
      .spyOn(global, "fetch")
      .mockResolvedValueOnce({
        ok: false,
        json: async () => ({
          message: "User with the given email doesn't exists.",
        }),
      } as Response)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ status: "OK" }),
      } as Response);

    renderWithRoutes("/forgot-password");

    fireEvent.click(screen.getByRole("button", { name: /send reset link/i }));
    expect(await screen.findByText("Email is required.")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "  sam@example.com  " },
    });
    fireEvent.click(screen.getByRole("button", { name: /send reset link/i }));

    expect(
      await screen.findByText("User with the given email doesn't exists.")
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(API.BE.REQUEST_RESET_PASSWORD, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "sam@example.com", client: "connectwm" }),
    });

    fireEvent.click(screen.getByRole("button", { name: /send reset link/i }));

    expect(await screen.findByText("Check your inbox")).toBeInTheDocument();
    expect(screen.getByText("sam@example.com")).toBeInTheDocument();
  });

  test("ResetPassword shows an invalid link state when token query param is missing", () => {
    const fetchMock = jest.spyOn(global, "fetch");
    renderWithRoutes("/reset-password");

    expect(screen.getByText("Invalid Reset Link")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /request a new reset link/i })
    ).toHaveAttribute("href", "/forgot-password");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("ResetPassword shows an invalid link state when token verification fails", async () => {
    jest.spyOn(global, "fetch").mockResolvedValueOnce({
      ok: false,
      json: async () => ({ message: "Invalid credentials!" }),
    } as Response);

    renderWithRoutes("/reset-password?token=expired-token");

    expect(await screen.findByText("Invalid Reset Link")).toBeInTheDocument();
    expect(screen.getByText("Invalid credentials!")).toBeInTheDocument();
  });

  test("ResetPassword verifies token, validates passwords, submits reset, and redirects to /login", async () => {
    const fetchMock = jest
      .spyOn(global, "fetch")
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ status: "OK", user: { _id: "1" } }),
      } as Response)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ status: "OK" }),
      } as Response);

    renderWithRoutes("/reset-password?token=valid-token");

    const newPasswordInput = await screen.findByLabelText("New password");
    const confirmPasswordInput = screen.getByLabelText("Confirm new password");

    fireEvent.change(newPasswordInput, { target: { value: "short" } });
    fireEvent.change(confirmPasswordInput, { target: { value: "mismatch" } });
    fireEvent.click(screen.getByRole("button", { name: /update password/i }));

    expect(
      await screen.findByText("New password must be at least 8 characters.")
    ).toBeInTheDocument();
    expect(screen.getByText("Passwords do not match.")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    fireEvent.change(newPasswordInput, { target: { value: "  newpass123  " } });
    fireEvent.change(confirmPasswordInput, { target: { value: "newpass123" } });
    fireEvent.click(screen.getByRole("button", { name: /update password/i }));

    await waitFor(() =>
      expect(screen.getByTestId("location")).toHaveTextContent("/login")
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      API.BE.RESET_PASSWORD,
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          validationToken: "valid-token",
          newPassword: "newpass123",
        }),
      })
    );
    expect(
      screen.getByText(
        "Your password has been updated. Sign in with your new password."
      )
    ).toBeInTheDocument();
  });

  test("ResetPassword surfaces server error without redirecting if token was already used", async () => {
    jest
      .spyOn(global, "fetch")
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ status: "OK", user: { _id: "1" } }),
      } as Response)
      .mockResolvedValueOnce({
        ok: false,
        json: async () => ({
          message: "Token is already used, please request a new reset link.",
        }),
      } as Response);

    renderWithRoutes("/reset-password?token=used-token");

    const newPasswordInput = await screen.findByLabelText("New password");
    const confirmPasswordInput = screen.getByLabelText("Confirm new password");

    fireEvent.change(newPasswordInput, { target: { value: "newpass123" } });
    fireEvent.change(confirmPasswordInput, { target: { value: "newpass123" } });
    fireEvent.click(screen.getByRole("button", { name: /update password/i }));

    expect(
      await screen.findByText(
        "Token is already used, please request a new reset link."
      )
    ).toBeInTheDocument();
    expect(screen.getByTestId("location")).toHaveTextContent(
      "/reset-password?token=used-token"
    );
  });
});

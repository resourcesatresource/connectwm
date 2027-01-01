import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { toast } from "sonner";

import ChangeEmailDrawer from "./ChangeEmailDrawer";

const mockLogin = jest.fn();

jest.mock("../context/AuthContext", () => ({
  useAuth: () => ({ token: "test-token", login: mockLogin }),
}));

jest.mock("sonner", () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
  },
}));

afterEach(() => {
  jest.restoreAllMocks();
  jest.clearAllMocks();
});

describe("ChangeEmailDrawer", () => {
  test("shows current email, toggles password visibility, completes flow, and resets on reopen", async () => {
    const fetchMock = jest
      .spyOn(global, "fetch")
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ challengeId: "ticket-1" }),
      } as Response)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          token: "new-token",
          user: {
            _id: "user-1",
            name: "Alice",
            email: "new@example.com",
            isAdmin: false,
          },
        }),
      } as Response);
    const onClose = jest.fn();

    const { rerender } = render(
      <ChangeEmailDrawer
        isOpen
        currentEmail="old@example.com"
        onClose={onClose}
      />
    );

    expect(screen.getByText("old@example.com")).toBeInTheDocument();
    const passwordInput = screen.getByLabelText("Current password");
    expect(passwordInput).toHaveAttribute("type", "password");
    fireEvent.click(screen.getByRole("button", { name: "Show password" }));
    expect(passwordInput).toHaveAttribute("type", "text");

    fireEvent.change(screen.getByLabelText("New email address"), {
      target: { value: "new@example.com" },
    });
    fireEvent.change(passwordInput, {
      target: { value: "secret123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send code" }));

    fireEvent.change(await screen.findByLabelText("Verification code"), {
      target: { value: "123456" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Verify email" }));

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(mockLogin).toHaveBeenCalledWith("new-token", {
      _id: "user-1",
      name: "Alice",
      email: "new@example.com",
      isAdmin: false,
    });
    expect(toast.success).toHaveBeenCalledWith("Email address updated.");
    expect(fetchMock).toHaveBeenCalledTimes(2);

    rerender(
      <ChangeEmailDrawer
        isOpen={false}
        currentEmail="new@example.com"
        onClose={onClose}
      />
    );
    rerender(
      <ChangeEmailDrawer
        isOpen
        currentEmail="new@example.com"
        onClose={onClose}
      />
    );

    expect(screen.getByLabelText("New email address")).toHaveValue("");
    expect(screen.queryByLabelText("Verification code")).toBeNull();
  });
});

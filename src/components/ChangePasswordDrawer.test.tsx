import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { toast } from "sonner";

import ChangePasswordDrawer from "./ChangePasswordDrawer";
import { API } from "../configs";

jest.mock("../context/AuthContext", () => ({
  useAuth: () => ({ token: "test-token", logout: jest.fn() }),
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

describe("ChangePasswordDrawer", () => {
  test("validates current, new, and confirm passwords client-side before calling API", async () => {
    const fetchMock = jest.spyOn(global, "fetch");
    const onClose = jest.fn();

    render(<ChangePasswordDrawer isOpen onClose={onClose} />);

    fireEvent.click(screen.getByRole("button", { name: /update password/i }));
    expect(
      await screen.findByText("Current password is required.")
    ).toBeInTheDocument();
    expect(screen.getByText("New password is required.")).toBeInTheDocument();
    expect(
      screen.getByText("Please confirm your new password.")
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Current Password"), {
      target: { value: "samepass12" },
    });
    fireEvent.change(screen.getByLabelText("New Password"), {
      target: { value: "samepass12" },
    });
    fireEvent.change(screen.getByLabelText("Confirm New Password"), {
      target: { value: "different12" },
    });
    fireEvent.click(screen.getByRole("button", { name: /update password/i }));

    expect(
      await screen.findByText(
        "New password must be different from your current password."
      )
    ).toBeInTheDocument();
    expect(screen.getByText("Passwords do not match.")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("maps invalidCurrentPassword error to currentPassword field", async () => {
    jest.spyOn(global, "fetch").mockResolvedValueOnce({
      ok: false,
      json: async () => ({
        id: "invalidCurrentPassword",
        message: "You have entered wrong current password.",
      }),
    } as Response);

    render(<ChangePasswordDrawer isOpen onClose={jest.fn()} />);

    fireEvent.change(screen.getByLabelText("Current Password"), {
      target: { value: "wrongpass1" },
    });
    fireEvent.change(screen.getByLabelText("New Password"), {
      target: { value: "newpass123" },
    });
    fireEvent.change(screen.getByLabelText("Confirm New Password"), {
      target: { value: "newpass123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /update password/i }));

    expect(
      await screen.findByText("You have entered wrong current password.")
    ).toBeInTheDocument();
  });

  test("submits trimmed passwords with x-auth-token and closes on success", async () => {
    const fetchMock = jest.spyOn(global, "fetch").mockResolvedValueOnce({
      ok: true,
      json: async () => ({ status: "OK" }),
    } as Response);
    const onClose = jest.fn();

    render(<ChangePasswordDrawer isOpen onClose={onClose} />);

    fireEvent.change(screen.getByLabelText("Current Password"), {
      target: { value: "  oldpass123  " },
    });
    fireEvent.change(screen.getByLabelText("New Password"), {
      target: { value: "  newpass123  " },
    });
    fireEvent.change(screen.getByLabelText("Confirm New Password"), {
      target: { value: "  newpass123  " },
    });
    fireEvent.click(screen.getByRole("button", { name: /update password/i }));

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(fetchMock).toHaveBeenCalledWith(API.BE.CHANGE_PASSWORD, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-auth-token": "test-token",
      },
      body: JSON.stringify({
        old: "oldpass123",
        new: "newpass123",
      }),
    });
    expect(toast.success).toHaveBeenCalledWith("Password changed successfully");
  });
});

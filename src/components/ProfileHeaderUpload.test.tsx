import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import ProfileHeaderUpload from "./ProfileHeaderUpload";

const mockRefreshProfile = jest.fn().mockResolvedValue(undefined);

jest.mock("../context/AuthContext", () => ({
  useAuth: () => ({ token: "test-token" }),
}));

jest.mock("../context/ProfileContext", () => ({
  useProfile: () => ({ refreshProfile: mockRefreshProfile }),
}));

afterEach(() => {
  jest.restoreAllMocks();
  mockRefreshProfile.mockClear();
});

test("hides remove button when no header image is set", () => {
  render(<ProfileHeaderUpload currentHeader={null} />);
  expect(screen.getByRole("button", { name: "Add header" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Remove header" })).not.toBeInTheDocument();
});

test("removes header image via PATCH /api/users/me and refreshes profile", async () => {
  const fetchSpy = jest.spyOn(global, "fetch").mockResolvedValue({
    ok: true,
    json: async () => ({ status: "OK" }),
  } as Response);

  render(<ProfileHeaderUpload currentHeader="data:image/jpeg;base64,banner" />);
  expect(screen.getByAltText("Profile header")).toHaveAttribute(
    "src",
    "data:image/jpeg;base64,banner",
  );

  fireEvent.click(screen.getByRole("button", { name: "Remove header" }));

  await waitFor(() => {
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringMatching(/\/users\/me$/),
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({ profileHeader: null }),
      }),
    );
  });
  await waitFor(() => {
    expect(mockRefreshProfile).toHaveBeenCalledTimes(1);
  });
  expect(screen.queryByAltText("Profile header")).not.toBeInTheDocument();
});

import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import AddLinkDrawer from "./AddLinkDrawer";
import EditLinkDrawer from "./EditLinkDrawer";
import ProfileEditDrawer from "./ProfileEditDrawer";

jest.mock("../context/AuthContext", () => ({
  useAuth: () => ({ token: "test-token" }),
}));

const mockRefreshProfile = jest.fn().mockResolvedValue(undefined);
const mockUserProfile = {
  _id: "user-1",
  name: "Sam",
  username: "sam_dev",
  email: "sam@example.com",
};

jest.mock("../context/ProfileContext", () => ({
  useProfile: () => ({
    userProfile: mockUserProfile,
    refreshProfile: mockRefreshProfile,
  }),
}));

jest.mock("sonner", () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
  },
}));

afterEach(() => {
  jest.restoreAllMocks();
  delete (window as { visualViewport?: unknown }).visualViewport;
});

describe("Drawer form validation and mobile keyboard layout", () => {
  test("AddLinkDrawer shows inline validation errors and omits empty optional fields", async () => {
    const fetchMock = jest.spyOn(global, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({}),
    } as Response);
    const onSuccess = jest.fn();
    const onClose = jest.fn();

    render(<AddLinkDrawer isOpen onClose={onClose} onSuccess={onSuccess} />);

    fireEvent.change(screen.getByLabelText(/link name/i), {
      target: { value: "  abc  " },
    });
    fireEvent.change(screen.getByLabelText(/link url/i), {
      target: { value: "invalid-url" },
    });
    fireEvent.click(screen.getByRole("button", { name: /save link/i }));

    expect(
      await screen.findByText(/between 5 and 50 characters/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/valid url starting with http/i)
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/link name/i), {
      target: { value: "  GitHub Profile  " },
    });
    fireEvent.change(screen.getByLabelText(/description/i), {
      target: { value: "   " },
    });
    fireEvent.change(screen.getByLabelText(/link url/i), {
      target: { value: "  https://github.com/sam  " },
    });
    fireEvent.click(screen.getByRole("button", { name: /save link/i }));

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const requestInit = fetchMock.mock.calls[0][1] as RequestInit;
    expect(JSON.parse(String(requestInit.body))).toEqual({
      name: "GitHub Profile",
      url: "https://github.com/sam",
    });
    expect(onSuccess).toHaveBeenCalledTimes(1);
  });

  test("EditLinkDrawer validates name and URL and trims submitted values", async () => {
    const fetchMock = jest.spyOn(global, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({}),
    } as Response);
    const onSuccess = jest.fn();
    const onClose = jest.fn();

    render(
      <EditLinkDrawer
        connection={{
          _id: "conn-1",
          name: "GitHub",
          url: "https://github.com/sam",
          description: "Code",
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-01T00:00:00.000Z",
        }}
        onClose={onClose}
        onSuccess={onSuccess}
      />
    );

    fireEvent.change(screen.getByLabelText(/link name/i), {
      target: { value: "ab" },
    });
    fireEvent.click(screen.getByRole("button", { name: /save changes/i }));

    expect(
      await screen.findByText(/between 5 and 50 characters/i)
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/link name/i), {
      target: { value: "  Portfolio Site  " },
    });
    fireEvent.change(screen.getByLabelText(/description/i), {
      target: { value: "" },
    });
    fireEvent.click(screen.getByRole("button", { name: /save changes/i }));

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const requestInit = fetchMock.mock.calls[0][1] as RequestInit;
    expect(JSON.parse(String(requestInit.body))).toEqual({
      name: "Portfolio Site",
      url: "https://github.com/sam",
      description: "",
      iconName: "",
    });
    expect(onSuccess).toHaveBeenCalledWith(
      expect.objectContaining({
        _id: "conn-1",
        name: "Portfolio Site",
        description: "",
      })
    );
  });

  test("ProfileEditDrawer trims name and username before PATCH /users/me", async () => {
    const fetchMock = jest.spyOn(global, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({ status: "OK" }),
    } as Response);
    const onClose = jest.fn();

    render(<ProfileEditDrawer isOpen onClose={onClose} />);

    fireEvent.change(screen.getByLabelText(/display name/i), {
      target: { value: "  Sam Updated  " },
    });
    fireEvent.change(screen.getByLabelText(/username/i), {
      target: { value: "  sam.updated-1  " },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /save profile changes/i })
    );

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const requestInit = fetchMock.mock.calls[0][1] as RequestInit;
    expect(JSON.parse(String(requestInit.body))).toEqual({
      name: "Sam Updated",
      username: "sam.updated-1",
    });
  });

  test("DrawerContent adjusts maxHeight and bottom offset when visualViewport shrinks for mobile keyboard", () => {
    const listeners: Record<string, Array<() => void>> = {};
    const mockViewport = {
      height: 800,
      offsetTop: 0,
      addEventListener: (event: string, cb: () => void) => {
        listeners[event] = listeners[event] || [];
        listeners[event].push(cb);
      },
      removeEventListener: (event: string, cb: () => void) => {
        listeners[event] = (listeners[event] || []).filter((fn) => fn !== cb);
      },
    };
    Object.defineProperty(window, "innerHeight", {
      configurable: true,
      value: 800,
    });
    Object.defineProperty(window, "visualViewport", {
      configurable: true,
      value: mockViewport,
    });

    render(<AddLinkDrawer isOpen onClose={jest.fn()} onSuccess={jest.fn()} />);

    const dialog = screen.getByRole("dialog");
    expect(dialog.style.maxHeight).toBe("784px");
    expect(dialog.style.bottom).toBe("");

    act(() => {
      mockViewport.height = 420;
      mockViewport.offsetTop = 0;
      (listeners.resize || []).forEach((cb) => cb());
    });

    expect(dialog.style.maxHeight).toBe("404px");
    expect(dialog.style.bottom).toBe("380px");
    expect(dialog.querySelector("[data-vaul-no-drag]")).not.toBeNull();
  });
});

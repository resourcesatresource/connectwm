import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Header from "./layout/Header";
import { ThemeProvider } from "./theme-provider";
import { AuthProvider } from "../context/AuthContext";
import { ProfileProvider } from "../context/ProfileContext";
import { getNewYearState } from "../utils/newYear";
import { NewYearAmbient, NewYearPill } from "./NewYearHeaderAccent";

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
  window.localStorage.clear();
});

describe("getNewYearState", () => {
  test("stays inactive before Dec 28 and after Jan 31", () => {
    expect(getNewYearState(new Date(2026, 11, 27), "")).toEqual({
      active: false,
      year: 2026,
    });
    expect(getNewYearState(new Date(2027, 1, 1), "")).toEqual({
      active: false,
      year: 2027,
    });
  });

  test("activates from Dec 28 through all of January with the upcoming/current year", () => {
    expect(getNewYearState(new Date(2026, 11, 28), "")).toEqual({
      active: true,
      year: 2027,
    });
    expect(getNewYearState(new Date(2027, 0, 1), "")).toEqual({
      active: true,
      year: 2027,
    });
    expect(getNewYearState(new Date(2027, 0, 31), "")).toEqual({
      active: true,
      year: 2027,
    });
  });

  test("supports ?newyear=1 preview override outside the window", () => {
    expect(getNewYearState(new Date(2027, 5, 15), "?newyear=1")).toEqual({
      active: true,
      year: 2027,
    });
  });
});

describe("NewYearHeaderAccent", () => {
  test("NewYearPill renders plain year badge and pops full-screen celebration on click", () => {
    jest.useFakeTimers();
    const listener = jest.fn();
    window.addEventListener("connectwm:newyear-burst", listener);

    render(<NewYearPill year={2027} />);
    const button = screen.getByRole("button", {
      name: /happy new year 2027/i,
    });
    expect(button).toHaveTextContent("2027");
    expect(button.textContent).toBe("2027");
    expect(screen.queryByRole("status")).toBeNull();

    fireEvent.click(button);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(screen.getByText("ConnectWM · 2027")).toBeInTheDocument();
    expect(screen.getByText("Happy New Year, 2027")).toBeInTheDocument();
    expect(document.body.querySelector("canvas")).toBeInTheDocument();

    act(() => {
      jest.advanceTimersByTime(4300);
    });
    expect(screen.queryByText("Happy New Year, 2027")).toBeNull();

    window.removeEventListener("connectwm:newyear-burst", listener);
  });

  test("Header and NewYearAmbient mount cleanly in jsdom", () => {
    const { container, unmount } = render(
      <ThemeProvider defaultTheme="light" storageKey="connectwm-theme-test">
        <AuthProvider>
          <ProfileProvider>
            <MemoryRouter>
              <NewYearAmbient />
              <Header />
            </MemoryRouter>
          </ProfileProvider>
        </AuthProvider>
      </ThemeProvider>
    );
    expect(container.querySelector("header")).toBeInTheDocument();
    expect(container.querySelector("canvas")).toBeInTheDocument();
    unmount();
  });

  test("tapping empty header triggers snow burst reduction while buttons stay unaffected", () => {
    const listener = jest.fn();
    window.addEventListener("connectwm:newyear-burst", listener);

    const { container } = render(
      <ThemeProvider defaultTheme="light" storageKey="connectwm-theme-test">
        <AuthProvider>
          <ProfileProvider>
            <MemoryRouter>
              <Header />
            </MemoryRouter>
          </ProfileProvider>
        </AuthProvider>
      </ThemeProvider>
    );

    const header = container.querySelector("header") as HTMLElement;
    fireEvent.click(header, { clientX: 120, clientY: 50 });
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener.mock.calls[0][0].detail).toMatchObject({
      reduceSnow: true,
    });

    const loginLink = screen.getByRole("link", { name: /login/i });
    fireEvent.click(loginLink);
    expect(listener).toHaveBeenCalledTimes(1);

    window.removeEventListener("connectwm:newyear-burst", listener);
  });
});

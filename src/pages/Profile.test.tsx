import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import Profile from "./Profile";

jest.mock("../context/AuthContext", () => ({ useAuth: () => ({ isAuthenticated: true, user: { _id: "507f1f77bcf86cd799439011" } }) }));
jest.mock("../components/CardList", () => () => <div>Links</div>);

const userId = "507f1f77bcf86cd799439011";
const profile = (username?: string, bio?: string) => [
  { _id: "customer", name: "Sam", bio, userId: { _id: userId, username }, connections: [] },
];
const Location = () => { const location = useLocation(); return <output data-testid="location">{location.pathname + location.search + location.hash}</output>; };
function show(path: string) {
  return render(<MemoryRouter initialEntries={[path]}><Location /><Routes><Route path="/u/:customerId" element={<Profile />} /></Routes></MemoryRouter>);
}
afterEach(() => {
  jest.restoreAllMocks();
  delete (navigator as { share?: unknown }).share;
  document.title = "ConnectWM | Connect With Me";
});

test("replaces an ID link with the username and preserves query and fragment", async () => {
  jest.spyOn(global, "fetch").mockResolvedValue({ ok: true, json: async () => profile("sam") } as Response);
  show(`/u/${userId}?from=share#links`);
  await waitFor(() => expect(screen.getByTestId("location")).toHaveTextContent("/u/sam?from=share#links"));
  expect(await screen.findByText("Public View:")).toBeInTheDocument();
});

test("retains the ID when a username is absent", async () => {
  jest.spyOn(global, "fetch").mockResolvedValue({ ok: true, json: async () => profile() } as Response);
  show(`/u/${userId}`);
  expect(await screen.findByText("Sam")).toBeInTheDocument();
  expect(screen.getByTestId("location")).toHaveTextContent(`/u/${userId}`);
});

test("retains the ID for usernames interpreted as database IDs", async () => {
  jest.spyOn(global, "fetch").mockResolvedValue({ ok: true, json: async () => profile("507f1f77bcf86cd799439099") } as Response);
  show(`/u/${userId}`);
  expect(await screen.findByText("Sam")).toBeInTheDocument();
  expect(screen.getByTestId("location")).toHaveTextContent(`/u/${userId}`);
});

test("uses 12-character usernames in profile URLs", async () => {
  jest.spyOn(global, "fetch").mockResolvedValue({ ok: true, json: async () => profile("bhagwat_tech") } as Response);
  show(`/u/${userId}`);
  await waitFor(() => expect(screen.getByTestId("location")).toHaveTextContent("/u/bhagwat_tech"));
});

test("does not redirect when loading a profile fails", async () => {
  jest.spyOn(global, "fetch").mockResolvedValue({ ok: false } as Response);
  show(`/u/${userId}`);
  expect(await screen.findByText("Unable to load social links")).toBeInTheDocument();
  expect(screen.getByTestId("location")).toHaveTextContent(`/u/${userId}`);
});

test("sets expressive document title and shares name:bio payload", async () => {
  const shareMock = jest.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "share", {
    configurable: true,
    value: shareMock,
  });

  jest.spyOn(global, "fetch").mockResolvedValue({
    ok: true,
    json: async () => profile("sam", "Building useful web tools"),
  } as Response);

  show(`/u/sam`);
  expect(await screen.findByText("Sam")).toBeInTheDocument();
  await waitFor(() => expect(document.title).toBe("Sam: Building useful web tools | ConnectWM"));

  fireEvent.click(screen.getByRole("button", { name: /share/i }));
  expect(shareMock).toHaveBeenCalledWith({
    title: "Sam",
    text: "Sam: Building useful web tools",
    url: `${window.location.origin}/u/sam`,
  });
});

test("formats joined date in UTC and hides invalid dates", async () => {
  const withTimestamp = (createdAt: string) => [
    { _id: "customer", name: "Sam", createdAt, userId: { _id: userId, username: "sam" }, connections: [] },
  ];
  jest.spyOn(global, "fetch").mockResolvedValueOnce({
    ok: true,
    json: async () => withTimestamp("2025-01-31T23:30:00.000Z"),
  } as Response);

  const { unmount } = show("/u/sam");
  expect(await screen.findByText(/Joined Jan 2025/)).toBeInTheDocument();
  unmount();

  jest.spyOn(global, "fetch").mockResolvedValueOnce({
    ok: true,
    json: async () => withTimestamp("not-a-date"),
  } as Response);

  show("/u/sam");
  expect(await screen.findByText("Sam")).toBeInTheDocument();
  expect(screen.queryByText(/Joined /)).not.toBeInTheDocument();
});

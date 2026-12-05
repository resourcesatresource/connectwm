import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import Profile from "./Profile";

jest.mock("../context/AuthContext", () => ({ useAuth: () => ({ isAuthenticated: true, user: { _id: "507f1f77bcf86cd799439011" } }) }));
jest.mock("../components/CardList", () => () => <div>Links</div>);

const userId = "507f1f77bcf86cd799439011";
const profile = (username?: string) => [{ _id: "customer", name: "Sam", userId: { _id: userId, username }, connections: [] }];
const Location = () => { const location = useLocation(); return <output data-testid="location">{location.pathname + location.search + location.hash}</output>; };
function show(path: string) {
  return render(<MemoryRouter initialEntries={[path]}><Location /><Routes><Route path="/u/:customerId" element={<Profile />} /></Routes></MemoryRouter>);
}
afterEach(() => jest.restoreAllMocks());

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
  jest.spyOn(global, "fetch").mockResolvedValue({ ok: true, json: async () => profile("abcdefghijkl") } as Response);
  show(`/u/${userId}`);
  expect(await screen.findByText("Sam")).toBeInTheDocument();
  expect(screen.getByTestId("location")).toHaveTextContent(`/u/${userId}`);
});

test("does not redirect when loading a profile fails", async () => {
  jest.spyOn(global, "fetch").mockResolvedValue({ ok: false } as Response);
  show(`/u/${userId}`);
  expect(await screen.findByText("Unable to load social links")).toBeInTheDocument();
  expect(screen.getByTestId("location")).toHaveTextContent(`/u/${userId}`);
});

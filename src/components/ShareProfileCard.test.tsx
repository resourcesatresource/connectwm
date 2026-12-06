import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import ShareProfileCard from "./ShareProfileCard";

afterEach(() => {
  jest.restoreAllMocks();
  delete (navigator as { share?: unknown }).share;
});

test("renders profile preview with name and bio and shares expressive payload", async () => {
  const shareMock = jest.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "share", {
    configurable: true,
    value: shareMock,
  });

  render(
    <ShareProfileCard
      customerId="507f1f77bcf86cd799439011"
      username="sam"
      name="Sam Rivera"
      bio="Indie hacker and designer"
    />,
  );

  expect(screen.getByText("Sam Rivera")).toBeInTheDocument();
  expect(screen.getByText("Indie hacker and designer")).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: /share link/i }));

  expect(shareMock).toHaveBeenCalledWith({
    title: "Sam Rivera",
    text: "Sam Rivera: Indie hacker and designer",
    url: `${window.location.origin}/u/sam`,
  });
});

import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import LinkFilters from "./LinkFilters";

test("search updates and sort choices are accessible by keyboard", async () => {
  const onSearchChange = jest.fn();
  const onSortChange = jest.fn();
  render(<LinkFilters search="" onSearchChange={onSearchChange} sortBy="original" onSortChange={onSortChange} />);
  fireEvent.change(screen.getByRole("searchbox", { name: "Search links" }), { target: { value: "portfolio" } });
  expect(onSearchChange).toHaveBeenCalledWith("portfolio");
  fireEvent.keyDown(screen.getByRole("button", { name: "Sort links" }), { key: "ArrowDown" });
  const item = await screen.findByRole("menuitemradio", { name: "Recently added" });
  fireEvent.click(item);
  expect(onSortChange).toHaveBeenCalledWith("created");
});

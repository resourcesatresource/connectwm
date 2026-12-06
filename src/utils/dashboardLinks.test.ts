import { filterAndSortLinks, iconUpdatePayload } from "./dashboardLinks";
import { Connection } from "../types";

const links: Connection[] = [
  { _id: "1", name: "Zulu", url: "https://example.com", description: "Work", iconName: "link", createdAt: "2024-01-01", updatedAt: "2025-01-01" },
  { _id: "2", name: "Alpha", url: "https://other.com", description: "", createdAt: "2025-01-01", updatedAt: "2024-01-01" },
];

test("filters fields case insensitively and sorts without mutating the original order", () => {
  expect(filterAndSortLinks(links, "WORK", "name").map((link) => link._id)).toEqual(["1"]);
  expect(filterAndSortLinks(links, "", "name").map((link) => link._id)).toEqual(["2", "1"]);
  expect(filterAndSortLinks(links, "", "created").map((link) => link._id)).toEqual(["2", "1"]);
  expect(filterAndSortLinks(links, "", "updated").map((link) => link._id)).toEqual(["1", "2"]);
  expect(links.map((link) => link._id)).toEqual(["1", "2"]);
});

test("icon updates retain the other backend fields", () => {
  expect(iconUpdatePayload(links[0], "github")).toEqual({ name: "Zulu", url: "https://example.com", description: "Work", iconName: "github" });
  expect(iconUpdatePayload(links[1], "link")).toEqual({ name: "Alpha", url: "https://other.com", iconName: "link" });
});

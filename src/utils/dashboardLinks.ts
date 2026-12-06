import { Connection } from "../types";

export function iconUpdatePayload(connection: Connection, iconName: string) {
  return { name: connection.name, url: connection.url, ...(connection.description && { description: connection.description }), iconName };
}

export function filterAndSortLinks(connections: Connection[], search: string, sortBy: string) {
  const query = search.trim().toLocaleLowerCase();
  const result = connections.filter((connection) =>
    [connection.name, connection.url, connection.description || ""].some((value) => value.toLocaleLowerCase().includes(query))
  );
  if (sortBy === "name") result.sort((a, b) => a.name.localeCompare(b.name));
  if (sortBy === "created" || sortBy === "updated") {
    const field = sortBy === "created" ? "createdAt" : "updatedAt";
    result.sort((a, b) => (Date.parse(b[field]) || 0) - (Date.parse(a[field]) || 0));
  }
  return result;
}

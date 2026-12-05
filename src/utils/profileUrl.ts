// Customer lookup treats ObjectId-shaped values as IDs before usernames.
export function profileIdentifier(userId: string, username?: string): string {
  if (!username || /^[a-f\d]{24}$/i.test(username) || new TextEncoder().encode(username).length === 12) {
    return userId;
  }
  return username;
}

export function profilePath(userId: string, username?: string): string {
  return `/u/${encodeURIComponent(profileIdentifier(userId, username))}`;
}

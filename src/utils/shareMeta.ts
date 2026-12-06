export function normalizeShareText(value?: string): string {
  if (!value) {
    return "";
  }
  return value.replace(/\s+/g, " ").trim();
}

export function truncateShareText(value: string | undefined, maxLength: number): string {
  const normalized = normalizeShareText(value);
  if (!normalized || normalized.length <= maxLength) {
    return normalized;
  }
  return `${normalized.slice(0, Math.max(0, maxLength - 1)).trimEnd()}…`;
}

export function formatProfileTitle(name?: string, bio?: string): string {
  const cleanName = normalizeShareText(name) || "ConnectWM Profile";
  const shortBio = truncateShareText(bio, 120);
  return shortBio ? `${cleanName}: ${shortBio} | ConnectWM` : `${cleanName} | ConnectWM`;
}

export function formatProfileDescription(name?: string, bio?: string): string {
  const cleanName = normalizeShareText(name) || "this creator";
  const shortBio = truncateShareText(bio, 200);
  return shortBio || `Connect with ${cleanName} on ConnectWM.`;
}

export function buildProfileSharePayload({
  name,
  bio,
  url,
}: {
  name?: string;
  bio?: string;
  url: string;
}): ShareData {
  const cleanName = normalizeShareText(name) || "ConnectWM Profile";
  const shortBio = truncateShareText(bio, 160);
  return {
    title: cleanName,
    text: shortBio ? `${cleanName}: ${shortBio}` : `Connect with ${cleanName} on ConnectWM.`,
    url,
  };
}

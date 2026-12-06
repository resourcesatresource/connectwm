export const DEFAULT_API_BASE_URL = "https://137-23-58-36.sslip.io/api";

const DATA_IMAGE_URL_REGEX = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/is;
const SUPPORTED_OG_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
]);
const META_STRIP_REGEX =
  /<meta\b[^>]*(?:name|property)\s*=\s*(?:"(?:description|og:[^"]*|twitter:[^"]*)"|'(?:description|og:[^']*|twitter:[^']*)'|(?:description|og:[^\s>]*|twitter:[^\s>]*))[^>]*>\s*/gi;
const TITLE_STRIP_REGEX = /<title\b[^>]*>[\s\S]*?<\/title>\s*/gi;

export function normalizeApiBaseUrl(rawUrl) {
  const value = typeof rawUrl === "string" ? rawUrl.trim() : "";
  return (value || DEFAULT_API_BASE_URL).replace(/\/+$/, "");
}

export function profileIdentifier(userId, username) {
  if (
    !username ||
    /^[a-f\d]{24}$/i.test(username) ||
    new TextEncoder().encode(username).length === 12
  ) {
    return userId;
  }
  return username;
}

export function normalizeText(value) {
  if (typeof value !== "string") {
    return "";
  }
  return value.replace(/\s+/g, " ").trim();
}

export function truncateText(value, maxLength) {
  const normalized = normalizeText(value);
  if (!normalized || normalized.length <= maxLength) {
    return normalized;
  }
  return `${normalized.slice(0, Math.max(0, maxLength - 1)).trimEnd()}…`;
}

export function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function hashString(value) {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

export function parseDataImageUrl(value) {
  if (typeof value !== "string") {
    return null;
  }
  const match = value.trim().match(DATA_IMAGE_URL_REGEX);
  if (!match) {
    return null;
  }
  const contentType = match[1].toLowerCase();
  const base64 = match[2].replace(/\s+/g, "");
  if (!base64) {
    return null;
  }
  return { contentType, base64 };
}

export function decodeBase64ToBytes(base64) {
  try {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

export function buildProfileMeta(customer, { origin }) {
  const cleanOrigin = String(origin || "").replace(/\/+$/, "");
  const name = normalizeText(customer?.name) || "ConnectWM Profile";
  const bio = normalizeText(customer?.bio);
  const username = normalizeText(customer?.userId?.username);
  const userId = normalizeText(customer?.userId?._id) || normalizeText(customer?._id);
  const canonicalId = userId ? profileIdentifier(userId, username) : username;
  const canonicalUrl = canonicalId
    ? `${cleanOrigin}/u/${encodeURIComponent(canonicalId)}`
    : `${cleanOrigin}/`;

  const description = bio
    ? truncateText(bio, 200)
    : `Connect with ${name} on ConnectWM.`;
  const pageTitle = bio
    ? `${name}: ${truncateText(bio, 120)} | ConnectWM`
    : `${name} | ConnectWM`;

  const rawImage = customer?.userId?.profileImage;
  const fallbackImage = `${cleanOrigin}/icons/favicon.jpg`;
  let imageUrl = fallbackImage;
  let imageType = "image/jpeg";
  let isFallbackImage = true;

  if (typeof rawImage === "string") {
    const trimmed = rawImage.trim();
    if (/^https?:\/\//i.test(trimmed)) {
      imageUrl = trimmed;
      imageType = "";
      isFallbackImage = false;
    } else {
      const parsed = parseDataImageUrl(trimmed);
      if (
        parsed &&
        canonicalId &&
        SUPPORTED_OG_IMAGE_TYPES.has(parsed.contentType)
      ) {
        const version = hashString(trimmed);
        imageUrl = `${cleanOrigin}/og-image/${encodeURIComponent(canonicalId)}?v=${version}`;
        imageType = parsed.contentType;
        isFallbackImage = false;
      }
    }
  }

  return {
    title: pageTitle,
    ogTitle: name,
    description,
    url: canonicalUrl,
    imageUrl,
    imageType,
    imageAlt: `${name}'s profile picture`,
    isFallbackImage,
  };
}

export function renderMetaTags(meta) {
  const lines = [
    `<title>${escapeHtml(meta.title)}</title>`,
    `<meta name="description" content="${escapeHtml(meta.description)}" />`,
    `<meta property="og:type" content="profile" />`,
    `<meta property="og:site_name" content="ConnectWM" />`,
    `<meta property="og:url" content="${escapeHtml(meta.url)}" />`,
    `<meta property="og:title" content="${escapeHtml(meta.ogTitle)}" />`,
    `<meta property="og:description" content="${escapeHtml(meta.description)}" />`,
    `<meta property="og:image" content="${escapeHtml(meta.imageUrl)}" />`,
    `<meta property="og:image:secure_url" content="${escapeHtml(meta.imageUrl)}" />`,
  ];

  if (meta.imageType) {
    lines.push(`<meta property="og:image:type" content="${escapeHtml(meta.imageType)}" />`);
  }
  if (meta.isFallbackImage) {
    lines.push(`<meta property="og:image:width" content="512" />`);
    lines.push(`<meta property="og:image:height" content="512" />`);
  }

  lines.push(
    `<meta property="og:image:alt" content="${escapeHtml(meta.imageAlt)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:site" content="@saurav_sanjay_" />`,
    `<meta name="twitter:title" content="${escapeHtml(meta.ogTitle)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(meta.description)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(meta.imageUrl)}" />`,
    `<meta name="twitter:image:alt" content="${escapeHtml(meta.imageAlt)}" />`,
  );

  return lines.join("\n    ");
}

export function injectMetaIntoHtml(html, meta) {
  const cleaned = html
    .replace(TITLE_STRIP_REGEX, "")
    .replace(META_STRIP_REGEX, "");
  const headTags = renderMetaTags(meta);

  if (/<\/head>/i.test(cleaned)) {
    return cleaned.replace(/<\/head>/i, `    ${headTags}\n  </head>`);
  }
  return `${headTags}\n${cleaned}`;
}

export async function fetchCustomerById(apiBaseUrl, customerId, { timeoutMs = 2500, fetchImpl = fetch } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const endpoint = `${normalizeApiBaseUrl(apiBaseUrl)}/customers/${encodeURIComponent(customerId)}`;
    const response = await fetchImpl(endpoint, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
    if (!response.ok) {
      return null;
    }
    const payload = await response.json();
    return Array.isArray(payload) ? payload[0] ?? null : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

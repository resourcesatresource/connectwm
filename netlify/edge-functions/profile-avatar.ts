import {
  decodeBase64ToBytes,
  fetchCustomerById,
  parseDataImageUrl,
} from "./lib/og.mjs";

const AVATAR_PATH_REGEX = /^\/og-image\/([^/]+)\/?$/;

declare const Netlify: {
  env: {
    get(key: string): string | undefined;
  };
};

interface EdgeContext {
  next: () => Promise<Response>;
}

export default async function profileAvatarHandler(
  request: Request,
  context: EdgeContext,
): Promise<Response> {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return context.next();
  }

  const url = new URL(request.url);
  const match = url.pathname.match(AVATAR_PATH_REGEX);
  if (!match) {
    return context.next();
  }

  let customerId: string;
  try {
    customerId = decodeURIComponent(match[1]);
  } catch {
    return context.next();
  }
  const apiBaseUrl =
    typeof Netlify !== "undefined"
      ? Netlify.env.get("REACT_APP_API_BASE_URL")
      : undefined;

  const customer = await fetchCustomerById(apiBaseUrl, customerId, {
    timeoutMs: 4000,
  });
  const rawImage = customer?.userId?.profileImage;

  if (typeof rawImage === "string" && /^https?:\/\//i.test(rawImage.trim())) {
    return Response.redirect(rawImage.trim(), 302);
  }

  const parsed = parseDataImageUrl(rawImage);
  const bytes = parsed ? decodeBase64ToBytes(parsed.base64) : null;

  if (!parsed || !bytes) {
    return Response.redirect(`${url.origin}/icons/favicon.jpg`, 302);
  }

  return new Response(request.method === "HEAD" ? null : bytes, {
    status: 200,
    headers: {
      "Content-Type": parsed.contentType,
      "Cache-Control": "public, max-age=300, stale-while-revalidate=600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

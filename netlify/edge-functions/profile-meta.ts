import {
  buildProfileMeta,
  fetchCustomerById,
  injectMetaIntoHtml,
} from "./lib/og.mjs";

const PROFILE_PATH_REGEX = /^\/u\/([^/]+)\/?$/;

declare const Netlify: {
  env: {
    get(key: string): string | undefined;
  };
};

interface EdgeContext {
  next: () => Promise<Response>;
}

export default async function profileMetaHandler(
  request: Request,
  context: EdgeContext,
): Promise<Response> {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return context.next();
  }

  const url = new URL(request.url);
  const match = url.pathname.match(PROFILE_PATH_REGEX);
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

  const [nextResponse, customer] = await Promise.all([
    context.next(),
    fetchCustomerById(apiBaseUrl, customerId, { timeoutMs: 2500 }),
  ]);

  const contentType = nextResponse.headers.get("content-type") || "";
  if (!customer || !contentType.toLowerCase().includes("text/html")) {
    return nextResponse;
  }

  const html = await nextResponse.text();
  const meta = buildProfileMeta(customer, { origin: url.origin });
  const updatedHtml = injectMetaIntoHtml(html, meta);

  const headers = new Headers(nextResponse.headers);
  headers.delete("content-length");
  headers.set("cache-control", "public, max-age=0, must-revalidate");

  return new Response(request.method === "HEAD" ? null : updatedHtml, {
    status: nextResponse.status,
    statusText: nextResponse.statusText,
    headers,
  });
}

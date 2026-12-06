import test from "node:test";
import assert from "node:assert/strict";
import {
  buildProfileMeta,
  decodeBase64ToBytes,
  escapeHtml,
  fetchCustomerById,
  injectMetaIntoHtml,
  normalizeApiBaseUrl,
  parseDataImageUrl,
} from "./og.mjs";

test("normalizeApiBaseUrl falls back to default and strips trailing slashes", () => {
  assert.equal(normalizeApiBaseUrl(undefined), "https://137-23-58-36.sslip.io/api");
  assert.equal(normalizeApiBaseUrl("  https://example.com/api/// "), "https://example.com/api");
});

test("parseDataImageUrl and decodeBase64ToBytes extract mime type and raw bytes", () => {
  const dataUrl = `data:image/jpeg;base64,${Buffer.from("avatar-bytes").toString("base64")}`;
  const parsed = parseDataImageUrl(dataUrl);
  assert.equal(parsed.contentType, "image/jpeg");
  const bytes = decodeBase64ToBytes(parsed.base64);
  assert.equal(Buffer.from(bytes).toString("utf8"), "avatar-bytes");
  assert.equal(parseDataImageUrl("not-a-data-url"), null);
});

test("buildProfileMeta builds expressive title, bio description, and cache-busted og:image", () => {
  const dataUrl = `data:image/jpeg;base64,${Buffer.from("img").toString("base64")}`;
  const meta = buildProfileMeta(
    {
      _id: "c1",
      name: "Saurav Sanjay",
      bio: "Building web apps\nand developer tools.",
      userId: {
        _id: "507f1f77bcf86cd799439011",
        username: "saurav",
        profileImage: dataUrl,
      },
    },
    { origin: "https://connectwm.netlify.app" },
  );

  assert.equal(meta.title, "Saurav Sanjay: Building web apps and developer tools. | ConnectWM");
  assert.equal(meta.ogTitle, "Saurav Sanjay");
  assert.equal(meta.description, "Building web apps and developer tools.");
  assert.equal(meta.url, "https://connectwm.netlify.app/u/saurav");
  assert.match(meta.imageUrl, /^https:\/\/connectwm\.netlify\.app\/og-image\/saurav\?v=[a-z0-9]+$/);
  assert.equal(meta.imageType, "image/jpeg");
  assert.equal(meta.isFallbackImage, false);
});

test("buildProfileMeta falls back to userId and default logo when username/avatar/bio are absent", () => {
  const meta = buildProfileMeta(
    {
      _id: "c1",
      name: "Sam",
      bio: "",
      userId: {
        _id: "507f1f77bcf86cd799439011",
        username: "507f1f77bcf86cd799439099",
        profileImage: null,
      },
    },
    { origin: "https://connectwm.netlify.app" },
  );

  assert.equal(meta.title, "Sam | ConnectWM");
  assert.equal(meta.description, "Connect with Sam on ConnectWM.");
  assert.equal(meta.url, "https://connectwm.netlify.app/u/507f1f77bcf86cd799439011");
  assert.equal(meta.imageUrl, "https://connectwm.netlify.app/icons/favicon.jpg");
  assert.equal(meta.isFallbackImage, true);
});

test("buildProfileMeta uses 12-character usernames in canonical profile URLs", () => {
  const meta = buildProfileMeta(
    {
      _id: "c1",
      name: "Bhagwat Mishra",
      bio: "",
      userId: {
        _id: "66a6754a2c8d524ad94f4c73",
        username: "bhagwat_tech",
        profileImage: null,
      },
    },
    { origin: "https://connectwm.netlify.app" },
  );

  assert.equal(meta.url, "https://connectwm.netlify.app/u/bhagwat_tech");
});

test("injectMetaIntoHtml replaces both multiline and CRA-minified meta tags with escaped content", () => {
  const minifiedHtml =
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name=description content="Old desc"><meta property=og:title content="Old Title"><meta property="og:image" content="./icons/favicon.jpg"><meta property="twitter:title" content="Old Twitter"><title>ConnectWM | Connect With Me</title><link rel="stylesheet" href="/static/css/main.css"></head><body><div id="root"></div></body></html>';

  const meta = buildProfileMeta(
    {
      name: 'Alice "A" & <Bob>',
      bio: 'Creator & "Builder"',
      userId: { _id: "507f1f77bcf86cd799439011", username: "alice" },
    },
    { origin: "https://connectwm.netlify.app" },
  );

  const output = injectMetaIntoHtml(minifiedHtml, meta);
  assert.ok(!output.includes("Old desc"));
  assert.ok(!output.includes("Old Title"));
  assert.ok(!output.includes("./icons/favicon.jpg"));
  assert.ok(!output.includes("Old Twitter"));
  assert.ok(output.includes('<link rel="stylesheet" href="/static/css/main.css">'));
  assert.ok(output.includes(`<title>${escapeHtml(meta.title)}</title>`));
  assert.ok(output.includes(`<meta property="og:title" content="Alice &quot;A&quot; &amp; &lt;Bob&gt;" />`));
  assert.ok(output.includes(`<meta property="og:description" content="Creator &amp; &quot;Builder&quot;" />`));
  assert.ok(output.includes(`<meta name="twitter:card" content="summary_large_image" />`));
});

test("fetchCustomerById returns first customer or null on error", async () => {
  const okCustomer = await fetchCustomerById("https://api.example.com/api/", "sam", {
    fetchImpl: async (url) => {
      assert.equal(url, "https://api.example.com/api/customers/sam");
      return new Response(JSON.stringify([{ name: "Sam" }]), { status: 200 });
    },
  });
  assert.deepEqual(okCustomer, { name: "Sam" });

  const notFound = await fetchCustomerById("https://api.example.com/api", "missing", {
    fetchImpl: async () => new Response("{}", { status: 404 }),
  });
  assert.equal(notFound, null);
});

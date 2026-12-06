import {
  buildProfileSharePayload,
  formatProfileDescription,
  formatProfileTitle,
} from "./shareMeta";

test("formatProfileTitle formats name:bio and falls back when bio is empty", () => {
  expect(formatProfileTitle("Saurav Sanjay", "Building\nweb apps")).toBe(
    "Saurav Sanjay: Building web apps | ConnectWM",
  );
  expect(formatProfileTitle("Saurav Sanjay", "")).toBe("Saurav Sanjay | ConnectWM");
});

test("formatProfileDescription uses bio or fallback message", () => {
  expect(formatProfileDescription("Sam", "Product designer")).toBe("Product designer");
  expect(formatProfileDescription("Sam", "   ")).toBe("Connect with Sam on ConnectWM.");
});

test("buildProfileSharePayload outputs name:bio text and canonical url", () => {
  expect(
    buildProfileSharePayload({
      name: "Sam",
      bio: "Full-stack developer",
      url: "https://connectwm.netlify.app/u/sam",
    }),
  ).toEqual({
    title: "Sam",
    text: "Sam: Full-stack developer",
    url: "https://connectwm.netlify.app/u/sam",
  });
});

import {
  validateBio,
  validateConfirmPassword,
  validateConnectionName,
  validateConnectionUrl,
  validateEmail,
  validateNewPassword,
  validateProfileName,
  validateRegisterPassword,
  validateRequiredTrimmed,
  validateUsername,
} from "./validation";

describe("validation helpers", () => {
  test("validateRequiredTrimmed rejects empty and whitespace-only values", () => {
    expect(validateRequiredTrimmed("", "Required")).toBe("Required");
    expect(validateRequiredTrimmed("   ", "Required")).toBe("Required");
    expect(validateRequiredTrimmed("  secret  ", "Required")).toBeUndefined();
  });

  test("validateEmail requires a valid trimmed email", () => {
    expect(validateEmail("   ")).toBe("Email is required.");
    expect(validateEmail("not-an-email")).toBe("Enter a valid email address.");
    expect(validateEmail("  user@example.com  ")).toBeUndefined();
  });

  test("validateRegisterPassword requires 8 trimmed characters", () => {
    expect(validateRegisterPassword("   ")).toBe("Password is required.");
    expect(validateRegisterPassword("  1234567  ")).toBe(
      "Password must be at least 8 characters."
    );
    expect(validateRegisterPassword("  12345678  ")).toBeUndefined();
  });

  test("validateNewPassword enforces 8 trimmed chars and optional difference from current", () => {
    expect(validateNewPassword("   ")).toBe("New password is required.");
    expect(validateNewPassword("1234567")).toBe(
      "New password must be at least 8 characters."
    );
    expect(validateNewPassword("  samepass1  ", "samepass1")).toBe(
      "New password must be different from your current password."
    );
    expect(validateNewPassword("  newpass12  ", "oldpass12")).toBeUndefined();
  });

  test("validateConfirmPassword requires a matching trimmed password", () => {
    expect(validateConfirmPassword("newpass12", "   ")).toBe(
      "Please confirm your new password."
    );
    expect(validateConfirmPassword("newpass12", "different")).toBe(
      "Passwords do not match."
    );
    expect(validateConfirmPassword("  newpass12 ", " newpass12  ")).toBeUndefined();
  });

  test("validateProfileName enforces TRIM_REGEX compatibility", () => {
    expect(validateProfileName("")).toBe("Display name is required.");
    expect(validateProfileName("   ")).toBe("Display name is required.");
    expect(validateProfileName("  Sam  ")).toBeUndefined();
    expect(validateProfileName("Sam")).toBeUndefined();
  });

  test("validateUsername enforces trimmed URL-safe handles", () => {
    expect(validateUsername("   ")).toBe("Username is required.");
    expect(validateUsername("bad user")).toBeDefined();
    expect(validateUsername("bad@user")).toBeDefined();
    expect(validateUsername("  sam_user-1.0  ")).toBeUndefined();
  });

  test("validateConnectionName enforces trimmed 5-50 characters", () => {
    expect(validateConnectionName("   ")).toBe("Link name is required.");
    expect(validateConnectionName("  abcd  ")).toBe(
      "Link name must be between 5 and 50 characters."
    );
    expect(validateConnectionName("a".repeat(51))).toBe(
      "Link name must be between 5 and 50 characters."
    );
    expect(validateConnectionName("  GitHub  ")).toBeUndefined();
    expect(validateConnectionName("a".repeat(50))).toBeUndefined();
  });

  test("validateConnectionUrl enforces http/https URIs", () => {
    expect(validateConnectionUrl("   ")).toBe("Link URL is required.");
    expect(validateConnectionUrl("ftp://example.com")).toBe(
      "Enter a valid URL starting with http:// or https://."
    );
    expect(validateConnectionUrl("example.com")).toBe(
      "Enter a valid URL starting with http:// or https://."
    );
    expect(validateConnectionUrl("  https://example.com/path  ")).toBeUndefined();
  });

  test("validateBio enforces max 500 characters and allows empty", () => {
    expect(validateBio("")).toBeUndefined();
    expect(validateBio("a".repeat(500))).toBeUndefined();
    expect(validateBio("a".repeat(501))).toBe(
      "Bio must be at most 500 characters."
    );
  });
});

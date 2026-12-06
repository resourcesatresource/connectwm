export const TRIM_REGEX = /^\S.*\S$|^\S$/;
export const USERNAME_REGEX = /^[a-zA-Z0-9._-]+$/;
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PASSWORD_MIN_LENGTH = 8;
export const CONNECTION_NAME_MIN = 5;
export const CONNECTION_NAME_MAX = 50;
export const BIO_MAX_LENGTH = 500;

export function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function validateRequiredTrimmed(
  value: string,
  emptyMessage: string
): string | undefined {
  if (!value.trim()) {
    return emptyMessage;
  }
  return undefined;
}

export function validateEmail(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) {
    return "Email is required.";
  }
  if (!EMAIL_REGEX.test(trimmed)) {
    return "Enter a valid email address.";
  }
  return undefined;
}

export function validateRegisterPassword(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) {
    return "Password is required.";
  }
  if (trimmed.length < PASSWORD_MIN_LENGTH) {
    return `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`;
  }
  return undefined;
}

export function validateNewPassword(
  value: string,
  currentPassword?: string
): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) {
    return "New password is required.";
  }
  if (trimmed.length < PASSWORD_MIN_LENGTH) {
    return `New password must be at least ${PASSWORD_MIN_LENGTH} characters.`;
  }
  if (currentPassword && currentPassword.trim() && trimmed === currentPassword.trim()) {
    return "New password must be different from your current password.";
  }
  return undefined;
}

export function validateConfirmPassword(
  newPassword: string,
  confirmPassword: string
): string | undefined {
  const trimmedConfirm = confirmPassword.trim();
  if (!trimmedConfirm) {
    return "Please confirm your new password.";
  }
  if (trimmedConfirm !== newPassword.trim()) {
    return "Passwords do not match.";
  }
  return undefined;
}

export function validateProfileName(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed || !TRIM_REGEX.test(trimmed)) {
    return "Display name is required.";
  }
  return undefined;
}

export function validateUsername(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) {
    return "Username is required.";
  }
  if (!TRIM_REGEX.test(trimmed) || !USERNAME_REGEX.test(trimmed)) {
    return "Username can only contain letters, numbers, dots, hyphens, and underscores.";
  }
  return undefined;
}

export function validateConnectionName(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) {
    return "Link name is required.";
  }
  if (
    trimmed.length < CONNECTION_NAME_MIN ||
    trimmed.length > CONNECTION_NAME_MAX
  ) {
    return `Link name must be between ${CONNECTION_NAME_MIN} and ${CONNECTION_NAME_MAX} characters.`;
  }
  return undefined;
}

export function validateConnectionUrl(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) {
    return "Link URL is required.";
  }
  if (!isValidHttpUrl(trimmed)) {
    return "Enter a valid URL starting with http:// or https://.";
  }
  return undefined;
}

export function validateBio(value: string): string | undefined {
  if (value.length > BIO_MAX_LENGTH) {
    return `Bio must be at most ${BIO_MAX_LENGTH} characters.`;
  }
  return undefined;
}

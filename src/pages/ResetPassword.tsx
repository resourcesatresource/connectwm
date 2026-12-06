import { type ChangeEvent, type FormEvent, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Key01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { toast } from "sonner";

import Header from "../components/layout/Header";
import { PasswordInput } from "../components/PasswordInput";
import { Alert, AlertDescription, AlertTitle } from "../components/ui/alert";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "../components/ui/field";
import { Skeleton } from "../components/ui/skeleton";
import { API } from "../configs";
import {
  validateConfirmPassword,
  validateNewPassword,
} from "../utils/validation";

type TokenStatus = "missing" | "verifying" | "ready" | "invalid";

type ResetValues = {
  newPassword: string;
  confirmPassword: string;
};

type ResetErrors = Partial<Record<keyof ResetValues, string>>;

const initialValues: ResetValues = {
  newPassword: "",
  confirmPassword: "",
};

function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get("token")?.trim() || "";

  const [tokenStatus, setTokenStatus] = useState<TokenStatus>(
    token ? "verifying" : "missing"
  );
  const [tokenError, setTokenError] = useState<string>(
    "Missing or invalid password reset link."
  );
  const [values, setValues] = useState<ResetValues>(initialValues);
  const [errors, setErrors] = useState<ResetErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!token) {
      setTokenStatus("missing");
      setTokenError("Missing or invalid password reset link.");
      return;
    }

    const controller = new AbortController();
    setTokenStatus("verifying");
    setFormError(null);

    const verifyToken = async () => {
      try {
        const response = await fetch(`${API.BE.AUTH}/verify-reset-token`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ token }),
          signal: controller.signal,
        });

        const responseData = await response.json().catch(() => null);

        if (!response.ok) {
          throw new Error(
            responseData?.message ||
              "This password reset link is invalid or has expired."
          );
        }

        if (!controller.signal.aborted) {
          setTokenStatus("ready");
        }
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }
        setTokenStatus("invalid");
        setTokenError(
          error instanceof Error
            ? error.message
            : "This password reset link is invalid or has expired."
        );
      }
    };

    verifyToken();

    return () => controller.abort();
  }, [token]);

  const handleChange =
    (field: keyof ResetValues) => (event: ChangeEvent<HTMLInputElement>) => {
      const nextValue = event.target.value;
      setValues((prev) => ({ ...prev, [field]: nextValue }));
      setErrors((prev) => ({ ...prev, [field]: undefined }));
      setFormError(null);
    };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const nextErrors: ResetErrors = {};
    const newPasswordError = validateNewPassword(values.newPassword);
    if (newPasswordError) {
      nextErrors.newPassword = newPasswordError;
    }

    const confirmPasswordError = validateConfirmPassword(
      values.newPassword,
      values.confirmPassword
    );
    if (confirmPasswordError) {
      nextErrors.confirmPassword = confirmPasswordError;
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch(API.BE.RESET_PASSWORD, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          validationToken: token,
          newPassword: values.newPassword.trim(),
        }),
      });

      const responseData = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          responseData?.message ||
            "Unable to reset your password. Please request a new link."
        );
      }

      toast.success("Password updated", {
        description: "You can now sign in with your new password.",
      });
      navigate("/login", {
        replace: true,
        state: { passwordResetSuccess: true },
      });
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : "An unexpected error occurred. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-background px-4 py-6 sm:px-6 lg:px-8">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-x-0 top-0 h-80 bg-[radial-gradient(circle_at_top,_hsl(var(--primary)/0.16),_transparent_62%)]" />
        <div className="absolute bottom-0 left-1/2 h-96 w-full max-w-5xl -translate-x-1/2 bg-[radial-gradient(circle,_hsl(var(--accent)/0.18),_transparent_68%)]" />
      </div>

      <div className="relative mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-6">
        <Header />

        <section className="grid flex-1 items-center gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)]">
          <Card className="border-border/70 bg-card/80">
            <CardHeader className="flex flex-col gap-4">
              <Badge
                variant="secondary"
                className="w-fit rounded-full px-4 py-1.5"
              >
                Password recovery
              </Badge>
              <CardTitle className="text-4xl sm:text-5xl">
                Choose a new password
              </CardTitle>
              <CardDescription className="max-w-xl text-base leading-7 sm:text-lg">
                Set a strong new password for your Connect With Me account so
                you can get back to managing your links and profile.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex items-start gap-4 rounded-3xl border border-border/70 bg-background/70 p-5">
                <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
                  <HugeiconsIcon icon={Key01Icon} strokeWidth={1.8} />
                </div>
                <div className="flex flex-col gap-2">
                  <h2 className="text-lg font-semibold text-foreground">
                    Security tips
                  </h2>
                  <p className="text-sm leading-6 text-muted-foreground">
                    Use at least 8 characters and avoid reusing passwords from
                    other sites.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/70 bg-card/90">
            <CardHeader className="flex flex-col gap-3">
              <CardTitle>Reset Password</CardTitle>
              <CardDescription>
                {tokenStatus === "verifying"
                  ? "Verifying your password reset link..."
                  : tokenStatus === "ready"
                  ? "Enter and confirm your new password below."
                  : "We could not validate this reset link."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {tokenStatus === "verifying" ? (
                <div className="flex flex-col gap-4" aria-busy="true">
                  <Skeleton className="h-10 w-full rounded-xl" />
                  <Skeleton className="h-10 w-full rounded-xl" />
                  <Skeleton className="h-10 w-full rounded-2xl" />
                </div>
              ) : tokenStatus === "missing" || tokenStatus === "invalid" ? (
                <div className="flex flex-col gap-6">
                  <Alert variant="destructive">
                    <AlertTitle>Invalid Reset Link</AlertTitle>
                    <AlertDescription>{tokenError}</AlertDescription>
                  </Alert>

                  <CardFooter className="flex flex-col items-stretch gap-3 p-0">
                    <Button asChild className="rounded-2xl">
                      <Link to="/forgot-password">
                        Request a new reset link
                      </Link>
                    </Button>
                    <Button asChild variant="ghost" className="rounded-2xl">
                      <Link to="/login">Back to Sign In</Link>
                    </Button>
                  </CardFooter>
                </div>
              ) : (
                <form
                  className="flex flex-col gap-6"
                  onSubmit={handleSubmit}
                  noValidate
                >
                  <FieldGroup>
                    <Field data-invalid={!!errors.newPassword}>
                      <FieldLabel htmlFor="reset-new-password">
                        New password
                      </FieldLabel>
                      <FieldContent>
                        <PasswordInput
                          id="reset-new-password"
                          name="newPassword"
                          autoComplete="new-password"
                          placeholder="Minimum 8 characters"
                          value={values.newPassword}
                          onChange={handleChange("newPassword")}
                          aria-invalid={!!errors.newPassword}
                        />
                        <FieldDescription>
                          Must be at least 8 characters long.
                        </FieldDescription>
                        <FieldError>{errors.newPassword}</FieldError>
                      </FieldContent>
                    </Field>

                    <Field data-invalid={!!errors.confirmPassword}>
                      <FieldLabel htmlFor="reset-confirm-password">
                        Confirm new password
                      </FieldLabel>
                      <FieldContent>
                        <PasswordInput
                          id="reset-confirm-password"
                          name="confirmPassword"
                          autoComplete="new-password"
                          placeholder="Re-enter your new password"
                          value={values.confirmPassword}
                          onChange={handleChange("confirmPassword")}
                          aria-invalid={!!errors.confirmPassword}
                        />
                        <FieldDescription>
                          Enter the same password again to confirm.
                        </FieldDescription>
                        <FieldError>{errors.confirmPassword}</FieldError>
                      </FieldContent>
                    </Field>
                  </FieldGroup>

                  {formError ? (
                    <Alert variant="destructive">
                      <AlertTitle>Reset Failed</AlertTitle>
                      <AlertDescription className="flex flex-col gap-2">
                        <span>{formError}</span>
                        <Link
                          to="/forgot-password"
                          className="w-fit font-medium underline underline-offset-4"
                        >
                          Request a new reset link
                        </Link>
                      </AlertDescription>
                    </Alert>
                  ) : null}

                  <CardFooter className="flex flex-col items-stretch gap-3 p-0">
                    <Button
                      type="submit"
                      className="rounded-2xl"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? "Updating password..." : "Update Password"}
                    </Button>
                    <Button asChild variant="ghost" className="rounded-2xl">
                      <Link to="/login">Back to Sign In</Link>
                    </Button>
                  </CardFooter>
                </form>
              )}
            </CardContent>
          </Card>
        </section>
      </div>
    </main>
  );
}

export default ResetPassword;

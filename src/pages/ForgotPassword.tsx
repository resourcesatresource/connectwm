import { type ChangeEvent, type FormEvent, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Mail01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { toast } from "sonner";

import Header from "../components/layout/Header";
import { Alert, AlertDescription, AlertTitle } from "../components/ui/alert";
import { Badge } from "../components/ui/badge";
import {Recovery} from "../EmailFlow";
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
import { Input } from "../components/ui/input";
import { API } from "../configs";
import { useAuth } from "../context/AuthContext";
import { validateEmail } from "../utils/validation";

function ForgotPassword() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const initialEmail =
    (location.state as { email?: string } | null)?.email ?? "";

  const [email, setEmail] = useState(initialEmail);
  const [emailError, setEmailError] = useState<string | undefined>(undefined);
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      navigate("/dashboard");
    }
  }, [isAuthenticated, navigate]);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    setEmail(event.target.value);
    setEmailError(undefined);
    setFormError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const validationError = validateEmail(email);
    setEmailError(validationError);

    if (validationError) {
      return;
    }

    const trimmedEmail = email.trim();
    setIsSubmitting(true);

    try {
      const response = await fetch(API.BE.REQUEST_RESET_PASSWORD, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: trimmedEmail,
          client: "connectwm",
        }),
      });

      const responseData = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          responseData?.message ||
            "Unable to send password reset email right now."
        );
      }

      setSubmittedEmail(trimmedEmail);
      toast.success("Reset link sent", {
        description: `Check ${trimmedEmail} for your password reset link.`,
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
                Account recovery
              </Badge>
              <CardTitle className="text-4xl sm:text-5xl">
                Reset your Connect With Me password
              </CardTitle>
              <CardDescription className="max-w-xl text-base leading-7 sm:text-lg">
                Enter the email address associated with your account and we will
                send you a secure link to choose a new password.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex items-start gap-4 rounded-3xl border border-border/70 bg-background/70 p-5">
                <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
                  <HugeiconsIcon icon={Mail01Icon} strokeWidth={1.8} />
                </div>
                <div className="flex flex-col gap-2">
                  <h2 className="text-lg font-semibold text-foreground">
                    1-hour reset window
                  </h2>
                  <p className="text-sm leading-6 text-muted-foreground">
                    Reset links expire after 1 hour and can only be used once. If
                    you do not see the email, check your spam folder.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/70 bg-card/90">
            <CardHeader className="flex flex-col gap-3">
              <CardTitle>Forgot Password</CardTitle>
              <CardDescription>
                {submittedEmail
                  ? "Only verified addresses receive a reset link."
                  : "We will email you a link to reset your password."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {submittedEmail ? (
                <div className="flex flex-col gap-6">
                  <Alert>
                    <AlertTitle>Check your inbox</AlertTitle>
                    <AlertDescription>
                      If verified, a reset link will be sent to{" "}
                      <span className="font-medium text-foreground">
                        {submittedEmail}
                      </span>
                      . The link is valid for 1 hour.
                    </AlertDescription>
                  </Alert>

                  <CardFooter className="flex flex-col items-stretch gap-3 p-0">
                    <Button asChild className="rounded-2xl">
                      <Link to="/login">Back to Sign In</Link>
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      className="rounded-2xl"
                      onClick={() => {
                        setSubmittedEmail(null);
                        setFormError(null);
                      }}
                    >
                      Try a different email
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
                    <Field data-invalid={!!emailError}>
                      <FieldLabel htmlFor="forgot-email">
                        Email address
                      </FieldLabel>
                      <FieldContent>
                        <Input
                          id="forgot-email"
                          name="email"
                          type="email"
                          autoComplete="email"
                          placeholder="alex@example.com"
                          value={email}
                          onChange={handleChange}
                          aria-invalid={!!emailError}
                        />
                        <FieldDescription>
                          The email you used during registration.
                        </FieldDescription>
                        <FieldError>{emailError}</FieldError>
                      </FieldContent>
                    </Field>
                  </FieldGroup>

                  {formError ? (
                    <Alert variant="destructive">
                      <AlertTitle>Request Failed</AlertTitle>
                      <AlertDescription>{formError}</AlertDescription>
                    </Alert>
                  ) : null}

                  <CardFooter className="flex flex-col items-stretch gap-3 p-0">
                    <Button
                      type="submit"
                      className="rounded-2xl"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? "Sending reset link..." : "Send Reset Link"}
                    </Button>
                    <Button asChild variant="ghost" className="rounded-2xl">
                      <Link to="/login">Back to Sign In</Link>
                    </Button>
                  </CardFooter>
                </form>
              )}
            <Recovery/></CardContent>
          </Card>
        </section>
      </div>
    </main>
  );
}

export default ForgotPassword;

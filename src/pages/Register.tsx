import { type ChangeEvent, type FormEvent, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import {
  UserAdd01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

import Header from "../components/layout/Header";
import { useAuth } from "../context/AuthContext";
import { API } from "../configs";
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
import { Input } from "../components/ui/input";
import {
  validateEmail,
  validateProfileName,
  validateRegisterPassword,
} from "../utils/validation";

type SignupValues = {
  name: string;
  email: string;
  password: string;
};

type SignupErrors = Partial<Record<keyof SignupValues, string>>;

const initialValues: SignupValues = {
  name: "",
  email: "",
  password: "",
};

function Register() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState<SignupValues>(initialValues);
  const [errors, setErrors] = useState<SignupErrors>({});
  const [formMessage, setFormMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/dashboard" />;
  }

  const validateForm = () => {
    const nextErrors: SignupErrors = {};

    const nameError = validateProfileName(values.name);
    if (nameError) {
      nextErrors.name = "Name is required.";
    }

    const emailError = validateEmail(values.email);
    if (emailError) {
      nextErrors.email = emailError;
    }

    const passwordError = validateRegisterPassword(values.password);
    if (passwordError) {
      nextErrors.password = passwordError;
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleChange =
    (field: keyof SignupValues) => (event: ChangeEvent<HTMLInputElement>) => {
      const nextValue = event.target.value;

      setValues((currentValues) => ({
        ...currentValues,
        [field]: nextValue,
      }));

      setErrors((currentErrors) => ({
        ...currentErrors,
        [field]: undefined,
      }));
    };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormMessage(null);
    setFormError(null);

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch(API.BE.USERS, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: values.name.trim(),
          email: values.email.trim(),
          password: values.password.trim(),
        }),
      });

      const responseData = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          responseData?.message || "Unable to create your account right now."
        );
      }

      if (responseData?.token) {
        const { token, ...user } = responseData;
        login(token, user);
        navigate("/dashboard");
      } else {
        setFormMessage("Your account has been created. You can now log in.");
        setValues(initialValues);
        setErrors({});
      }
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : "Unable to create your account right now."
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

        <section className="grid flex-1 items-center gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
          <Card className="border-border/70 bg-card/80">
            <CardHeader className="flex flex-col gap-4">
              <Badge variant="secondary" className="w-fit rounded-full px-4 py-1.5">
                Get started
              </Badge>
              <CardTitle className="text-4xl sm:text-5xl">
                Create your Connect With Me account
              </CardTitle>
              <CardDescription className="max-w-xl text-base leading-7 sm:text-lg">
                Start building a page people can open in one tap to find your best links, content, and contact points.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-6">
              <div className="flex items-start gap-4 rounded-3xl border border-border/70 bg-background/70 p-5">
                <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
                  <HugeiconsIcon icon={UserAdd01Icon} strokeWidth={1.8} />
                </div>
                <div className="flex flex-col gap-2">
                  <h2 className="text-lg font-semibold text-foreground">
                    Make it easy to connect
                  </h2>
                  <p className="text-sm leading-6 text-muted-foreground">
                    Set up your account and get ready to share one polished page instead of a scattered list of URLs.
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <Card className="border-border/70 bg-background/60">
                  <CardContent className="flex flex-col gap-2 p-5">
                    <p className="text-sm font-medium text-foreground">Creator-ready</p>
                    <p className="text-sm text-muted-foreground">
                      Build a page that feels personal, polished, and easy to share.
                    </p>
                  </CardContent>
                </Card>
                <Card className="border-border/70 bg-background/60">
                  <CardContent className="flex flex-col gap-2 p-5">
                    <p className="text-sm font-medium text-foreground">Audience-friendly</p>
                    <p className="text-sm text-muted-foreground">
                      Give visitors one simple destination for everything you want them to see.
                    </p>
                  </CardContent>
                </Card>
                <Card className="border-border/70 bg-background/60">
                  <CardContent className="flex flex-col gap-2 p-5">
                    <p className="text-sm font-medium text-foreground">Easy to update</p>
                    <p className="text-sm text-muted-foreground">
                      Refresh your links any time without changing the page you already share.
                    </p>
                  </CardContent>
                </Card>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/70 bg-card/90">
            <CardHeader className="flex flex-col gap-3">
              <CardTitle>Sign up</CardTitle>
              <CardDescription>
                Create your account and start building your Connect With Me page.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form className="flex flex-col gap-6" onSubmit={handleSubmit} noValidate>
                <FieldGroup>
                  <Field data-invalid={!!errors.name}>
                    <FieldLabel htmlFor="name">Full name</FieldLabel>
                    <FieldContent>
                      <Input
                        id="name"
                        name="name"
                        placeholder="Aarav Mehta"
                        value={values.name}
                        onChange={handleChange("name")}
                        aria-invalid={!!errors.name}
                      />
                      <FieldDescription>
                        This is the public-facing name for the account owner.
                      </FieldDescription>
                      <FieldError>{errors.name}</FieldError>
                    </FieldContent>
                  </Field>

                  <Field data-invalid={!!errors.email}>
                    <FieldLabel htmlFor="email">Email</FieldLabel>
                    <FieldContent>
                      <Input
                        id="email"
                        name="email"
                        type="email"
                        placeholder="you@example.com"
                        value={values.email}
                        onChange={handleChange("email")}
                        aria-invalid={!!errors.email}
                      />
                      <FieldDescription>
                        We will use this for account access and future auth steps.
                      </FieldDescription>
                      <FieldError>{errors.email}</FieldError>
                    </FieldContent>
                  </Field>

                  <Field data-invalid={!!errors.password}>
                    <FieldLabel htmlFor="password">Password</FieldLabel>
                    <FieldContent>
                      <Input
                        id="password"
                        name="password"
                        type="password"
                        placeholder="Minimum 8 characters"
                        value={values.password}
                        onChange={handleChange("password")}
                        aria-invalid={!!errors.password}
                      />
                      <FieldDescription>
                        Use at least 8 characters to start with a valid credential.
                      </FieldDescription>
                      <FieldError>{errors.password}</FieldError>
                    </FieldContent>
                  </Field>
                </FieldGroup>

                {formError ? (
                  <Alert variant="destructive">
                    <AlertTitle>Signup failed</AlertTitle>
                    <AlertDescription>{formError}</AlertDescription>
                  </Alert>
                ) : null}

                {formMessage ? (
                  <Alert>
                    <AlertTitle>Signup complete</AlertTitle>
                    <AlertDescription>{formMessage}</AlertDescription>
                  </Alert>
                ) : null}

                <CardFooter className="flex flex-col items-stretch gap-3 p-0">
                  <Button type="submit" className="rounded-2xl" disabled={isSubmitting}>
                    {isSubmitting ? "Creating account..." : "Create account"}
                  </Button>
                  <Button asChild variant="ghost" className="rounded-2xl">
                    <Link to="/">Continue as guest</Link>
                  </Button>
                </CardFooter>
              </form>
            </CardContent>
          </Card>
        </section>
      </div>
    </main>
  );
}

export default Register;


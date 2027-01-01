import { API } from "./configs";
import { useState, useEffect, useId } from "react";
import { Alert, AlertDescription } from "./components/ui/alert";
import { Button } from "./components/ui/button";
import { Field, FieldGroup, FieldLabel } from "./components/ui/field";
import { Input } from "./components/ui/input";
import { PasswordInput } from "./components/PasswordInput";
import { cn } from "./lib/utils";
import "./EmailFlow.css";
const base = API.BE.BASE;
const supportEmail =
  process.env.REACT_APP_SUPPORT_EMAIL?.trim() ||
  "resourcesatresource@gmail.com";
type Details = { _id: string; name: string; email: string; isAdmin: boolean };
type Props = {
  purpose: "signup" | "account" | "recover" | "support";
  current?: string;
  token?: string;
  signup?: { email: string; name: string; password: string };
  cancel?: () => void;
  cancelLabel?: string;
  inDrawer?: boolean;
  onBusyChange?: (busy: boolean) => void;
  done?: (token: string, user: Details) => void;
};

async function submit(path: string, body: object, token?: string) {
  const response = await fetch(base + path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { "x-auth-token": token } : {}),
    },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok && data.id !== "confirmReclaim")
    throw Error(data.message || "Please try again.");
  return data;
}

export function EmailFlow({
  purpose,
  current,
  token,
  signup,
  cancel,
  cancelLabel,
  inDrawer = false,
  onBusyChange,
  done,
}: Props) {
  const idPrefix = useId();
  const [email, setEmail] = useState(signup?.email || current || "");
  const [password, setPassword] = useState("");
  const [formerEmail, setFormer] = useState("");
  const [invitation, setInvitation] = useState("");
  const [challengeId, setChallenge] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [reclaim, setReclaim] = useState(false);
  const [wait, setWait] = useState(0);
  const [complete, setComplete] = useState(false);
  const support = purpose === "support";
  const recover = purpose === "recover";
  const target = email.trim().toLowerCase();
  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);
  useEffect(() => {
    onBusyChange?.(busy);
  }, [busy, onBusyChange]);
  useEffect(() => {
    return () => {
      onBusyChange?.(false);
    };
  }, [onBusyChange]);
  async function run(send: boolean) {
    setBusy(true);
    setError("");
    try {
      const ticket = support ? { invitation: invitation.trim() } : {};
      if (send) {
        const data = await submit(
          "/auth/email/request",
          {
            purpose,
            email: target,
            ...ticket,
            ...(recover ? { formerEmail: formerEmail.trim() } : {}),
            ...(password && !support ? { password: password.trim() } : {}),
          },
          token,
        );
        setChallenge(data.challengeId);
        setWait(60);
        setCode("");
        setReclaim(false);
        return;
      }
      const proof = { challengeId, code };
      const result = signup
        ? await submit("/users", { ...signup, ...proof, reclaim })
        : await submit(
            "/auth/email/confirm",
            {
              ...proof,
              purpose,
              ...(purpose === "account" && reclaim ? { reclaim: true } : {}),
              ...ticket,
              ...(support ? { newPassword: password.trim() } : {}),
            },
            token,
          );
      if (result.id === "confirmReclaim") {
        setReclaim(true);
        return;
      }
      if (done) done(result.token, result.user || result);
      else setComplete(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }
  if (complete)
    return (
      <p role="status" className="text-sm text-muted-foreground">
        Your email is verified. Sign in with your new address.
      </p>
    );

  const labelClassName = inDrawer
    ? "text-sm font-semibold uppercase tracking-wider text-muted-foreground"
    : undefined;
  const inputClassName = inDrawer
    ? "h-12 rounded-2xl border-border/70 bg-muted/30 text-base focus:ring-primary/20"
    : undefined;
  const primaryButtonClassName = inDrawer
    ? "h-12 w-full rounded-2xl text-base font-semibold shadow-lg shadow-primary/20"
    : "w-full rounded-2xl";
  const secondaryButtonClassName = inDrawer
    ? "h-12 w-full rounded-2xl border-border/70 text-base font-semibold"
    : "w-full rounded-2xl border-border/70";
  const resolvedCancelLabel =
    cancelLabel || (signup ? "Edit signup details" : "Sign out");
  const codeId = `${idPrefix}-code`;
  const formerEmailId = `${idPrefix}-former-email`;
  const invitationId = `${idPrefix}-invitation`;
  const emailId = `${idPrefix}-email`;
  const passwordId = `${idPrefix}-password`;

  return (
    <form
      className={cn("email-flow", inDrawer && "email-flow--drawer")}
      onSubmit={(e) => {
        e.preventDefault();
        void run(!challengeId);
      }}
    >
      <fieldset disabled={busy} className="flex flex-col gap-5">
        <FieldGroup className="flex flex-col gap-5">
          {challengeId ? (
            <>
              <p role="status" className="text-sm text-muted-foreground">
                Enter the six-digit code sent to{" "}
                <strong className="font-semibold text-foreground">
                  {target}
                </strong>
                . It expires in 10 minutes.
              </p>
              <Field>
                <FieldLabel htmlFor={codeId} className={labelClassName}>
                  Verification code
                </FieldLabel>
                <Input
                  id={codeId}
                  required
                  autoFocus
                  autoComplete="one-time-code"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  disabled={busy}
                  value={code}
                  placeholder="000000"
                  className={cn(inputClassName, "tracking-widest")}
                  onChange={(e) => {
                    setCode(e.target.value);
                    setReclaim(false);
                  }}
                />
              </Field>
              {reclaim && (
                <Alert className="border-amber-500/50 bg-amber-500/10 text-amber-900 dark:text-amber-200">
                  <AlertDescription>
                    An unverified account uses this address.{" "}
                    {signup
                      ? "Creating a separate account will remove this address from it. If it’s yours, go back and sign in to keep your data."
                      : "Claiming it removes the address from that account. Your current account keeps its data. No data will be transferred."}
                  </AlertDescription>
                </Alert>
              )}
            </>
          ) : (
            <>
              {recover && (
                <Field>
                  <FieldLabel
                    htmlFor={formerEmailId}
                    className={labelClassName}
                  >
                    Previous email
                  </FieldLabel>
                  <Input
                    id={formerEmailId}
                    type="email"
                    autoComplete="email"
                    required
                    disabled={busy}
                    value={formerEmail}
                    className={inputClassName}
                    onChange={(e) => setFormer(e.target.value)}
                  />
                </Field>
              )}
              {support && (
                <Field>
                  <FieldLabel htmlFor={invitationId} className={labelClassName}>
                    Invitation from support
                  </FieldLabel>
                  <Input
                    id={invitationId}
                    required
                    disabled={busy}
                    value={invitation}
                    className={inputClassName}
                    onChange={(e) => setInvitation(e.target.value)}
                  />
                </Field>
              )}
              {signup ? (
                <p className="text-sm text-muted-foreground">
                  Send a verification code to{" "}
                  <strong className="font-semibold text-foreground">
                    {email}
                  </strong>
                  ?
                </p>
              ) : (
                <Field>
                  <FieldLabel htmlFor={emailId} className={labelClassName}>
                    {current ? "Email address" : "New email address"}
                  </FieldLabel>
                  <Input
                    id={emailId}
                    required
                    type="email"
                    autoComplete="email"
                    disabled={busy}
                    value={email}
                    placeholder={current ? undefined : "you@example.com"}
                    className={inputClassName}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </Field>
              )}
              {!signup && (recover || support || target !== current) && (
                <Field>
                  <FieldLabel htmlFor={passwordId} className={labelClassName}>
                    {support
                      ? "New password"
                      : recover
                        ? "Original password"
                        : "Current password"}
                  </FieldLabel>
                  <PasswordInput
                    id={passwordId}
                    required
                    minLength={support ? 8 : 1}
                    autoComplete={support ? "new-password" : "current-password"}
                    disabled={busy}
                    value={password}
                    placeholder={
                      support
                        ? "Minimum 8 characters"
                        : recover
                          ? "Enter original password"
                          : "Enter current password"
                    }
                    className={inputClassName}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </Field>
              )}
            </>
          )}
        </FieldGroup>

        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className={cn("flex flex-col gap-2", inDrawer && "mt-2 pb-4")}>
          <Button
            type="submit"
            size={inDrawer ? "lg" : "default"}
            className={primaryButtonClassName}
            disabled={busy}
          >
            {busy
              ? "Please wait…"
              : !challengeId
                ? "Send code"
                : reclaim
                  ? signup
                    ? "Create separate account"
                    : "Claim address for this account"
                  : signup
                    ? "Verify and create account"
                    : "Verify email"}
          </Button>
          {challengeId && (
            <>
              <Button
                type="button"
                variant="outline"
                size={inDrawer ? "lg" : "default"}
                className={secondaryButtonClassName}
                disabled={busy || wait > 0}
                onClick={() => void run(true)}
              >
                Resend code{wait > 0 ? " in " + wait + "s" : ""}
              </Button>
              {!signup && (
                <Button
                  type="button"
                  variant="ghost"
                  size={inDrawer ? "lg" : "default"}
                  className={cn(
                    inDrawer ? "h-12 w-full rounded-2xl text-base font-semibold" : "w-full rounded-2xl",
                  )}
                  disabled={busy}
                  onClick={() => {
                    setChallenge("");
                    setError("");
                    setReclaim(false);
                  }}
                >
                  Edit details
                </Button>
              )}
            </>
          )}
          {cancel && (
            <Button
              type="button"
              variant="outline"
              size={inDrawer ? "lg" : "default"}
              className={secondaryButtonClassName}
              disabled={busy}
              onClick={cancel}
            >
              {resolvedCancelLabel}
            </Button>
          )}
        </div>
      </fieldset>
    </form>
  );
}
export function Recovery() {
  const [recover, setRecover] = useState(false);
  const [support, setSupport] = useState(false);
  return (
    <section className="email-help mt-4 flex flex-col gap-2 text-sm">
      <details onToggle={(event) => setRecover(event.currentTarget.open)}>
        <summary className="text-foreground">Recover a previous account</summary>
        <p className="mb-3 text-muted-foreground">
          If someone claimed your unverified address, enter your former sign-in
          details and a different email you control.
        </p>
        {recover && <EmailFlow purpose="recover" />}
      </details>
      <details>
        <summary className="text-foreground">
          Forgot your password before verifying?
        </summary>
        <p className="mb-2 text-muted-foreground">
          Contact{" "}
          {supportEmail ? (
            <a
              href={"mailto:" + supportEmail}
              className="font-medium text-primary underline underline-offset-4"
            >
              {supportEmail}
            </a>
          ) : (
            "account support"
          )}{" "}
          to confirm ownership. Never share passwords or codes. If ownership
          cannot be confirmed, create a new account.
        </p>
        <details onToggle={(event) => setSupport(event.currentTarget.open)}>
          <summary className="text-foreground">Use a support invitation</summary>
          {support && <EmailFlow purpose="support" />}
        </details>
      </details>
    </section>
  );
}

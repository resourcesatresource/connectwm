import { API } from "./configs";
import { useState, useEffect } from "react";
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
  done,
}: Props) {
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
      <p role="status">
        Your email is verified. Sign in with your new address.
      </p>
    );
  return (
    <form
      className="email-flow"
      onSubmit={(e) => {
        e.preventDefault();
        void run(!challengeId);
      }}
    >
      <fieldset disabled={busy}>
        {challengeId ? (
          <>
            <p role="status">
              Enter the six-digit code sent to <strong>{target}</strong>. It
              expires in 10 minutes.
            </p>
            <label>
              Verification code
              <input
                required
                autoFocus
                autoComplete="one-time-code"
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                value={code}
                onChange={(e) => {
                  setCode(e.target.value);
                  setReclaim(false);
                }}
              />
            </label>
            {reclaim && (
              <p role="alert">
                An unverified account uses this address.{" "}
                {signup
                  ? "Creating a separate account will remove this address from it. If it’s yours, go back and sign in to keep your data."
                  : "Claiming it removes the address from that account. Your current account keeps its data. No data will be transferred."}
              </p>
            )}
          </>
        ) : (
          <>
            {recover && (
              <label>
                Previous email
                <input
                  type="email"
                  required
                  value={formerEmail}
                  onChange={(e) => setFormer(e.target.value)}
                />
              </label>
            )}
            {support && (
              <label>
                Invitation from support
                <input
                  required
                  value={invitation}
                  onChange={(e) => setInvitation(e.target.value)}
                />
              </label>
            )}
            {signup ? (
              <p>
                Send a verification code to <strong>{email}</strong>?
              </p>
            ) : (
              <label>
                {current ? "Email address" : "New email address"}
                <input
                  required
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
            )}
            {!signup && (recover || support || target !== current) && (
              <label>
                {support
                  ? "New password"
                  : recover
                    ? "Original password"
                    : "Current password"}
                <input
                  type="password"
                  required
                  minLength={support ? 8 : 1}
                  autoComplete={support ? "new-password" : "current-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>
            )}
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <button type="submit">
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
        </button>
        {challengeId && (
          <>
            <button type="button" disabled={wait > 0} onClick={() => run(true)}>
              Resend code{wait > 0 ? " in " + wait + "s" : ""}
            </button>
            {!signup && (
              <button
                type="button"
                onClick={() => {
                  setChallenge("");
                  setError("");
                  setReclaim(false);
                }}
              >
                Edit details
              </button>
            )}
          </>
        )}
        {cancel && (
          <button type="button" onClick={cancel}>
            {signup ? "Edit signup details" : "Sign out"}
          </button>
        )}
      </fieldset>
    </form>
  );
}
export function Recovery() {
  const [recover, setRecover] = useState(false);
  const [support, setSupport] = useState(false);
  return (
    <section className="email-help">
      <details onToggle={(event) => setRecover(event.currentTarget.open)}>
        <summary>Recover a previous account</summary>
        <p>
          If someone claimed your unverified address, enter your former sign-in
          details and a different email you control.
        </p>
        {recover && <EmailFlow purpose="recover" />}
      </details>
      <details>
        <summary>Forgot your password before verifying?</summary>
        <p>
          Contact{" "}
          {supportEmail ? (
            <a href={"mailto:" + supportEmail}>{supportEmail}</a>
          ) : (
            "account support"
          )}{" "}
          to confirm ownership. Never share passwords or codes. If ownership
          cannot be confirmed, create a new account.
        </p>
        <details onToggle={(event) => setSupport(event.currentTarget.open)}>
          <summary>Use a support invitation</summary>
          {support && <EmailFlow purpose="support" />}
        </details>
      </details>
    </section>
  );
}

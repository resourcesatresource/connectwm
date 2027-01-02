import { EmailFlow } from "../EmailFlow";
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
  useCallback,
} from "react";
import { API } from "../configs";
import { User } from "../types";
import { useAuth } from "./AuthContext";
import { toast } from "sonner";

interface ProfileContextType {
  verificationGate: ReactNode;
  userProfile: User | null;
  isLoading: boolean;
  refreshProfile: () => Promise<void>;
}

const ProfileContext = createContext<ProfileContextType | undefined>(undefined);

export const ProfileProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const [check, setCheck] = useState(
    null as null | { token: string; email?: string; pending: boolean },
  );
  const [failed, setFailed] = useState(false);
  const { login, token, user: authUser, isAuthenticated, logout } = useAuth();
  const [userProfile, setUserProfile] = useState<User | null>(
    authUser ? { ...authUser, role: undefined } : null,
  );
  const [isLoading, setIsLoading] = useState(false);

  const activeToken = React.useRef(token);
  activeToken.current = token;
  const refreshProfile = useCallback(async () => {
    if (!token) return;

    const current = () =>
      activeToken.current === token &&
      localStorage.getItem("connectwm-token") === token;
    if (!current()) return;
    setFailed(false);
    setIsLoading(true);
    setUserProfile((prev) => (prev ? { ...prev, role: undefined } : null));
    try {
      const response = await fetch(API.BE.VERIFY_TOKEN, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ token }),
      });

      if (!current()) return;
      if (response.status === 401) {
        toast.error(
          "Your session has expired or is no longer valid. Please sign in again.",
        );
        logout();
        return;
      }

      if (!response.ok) {
        throw new Error("Failed to verify token");
      }

      const data = await response.json();
      if (!current()) return;
      if (data.status === "OK" && data.user) {
        setCheck({
          token,
          email: data.user.email,
          pending: !!data.verificationRequired,
        });
        setUserProfile(data.user);
        // Also update the stored user in localStorage to keep it in sync for AuthContext
        try {
          localStorage.setItem("connectwm-user", JSON.stringify(data.user));
        } catch {
          // Ignore storage quota / privacy mode errors when caching base64 images
        }
      }
    } catch (err) {
      if (current()) setFailed(true);
    } finally {
      if (current()) setIsLoading(false);
    }
  }, [token, logout]);

  // Sync with AuthContext user when login/logout happens
  useEffect(() => {
    setUserProfile(authUser ? { ...authUser, role: undefined } : null);
  }, [authUser]);

  // Initial fetch on mount if authenticated
  useEffect(() => {
    if (isAuthenticated) {
      refreshProfile();
    } else {
      setIsLoading(false);
      setCheck(null);
    }
  }, [isAuthenticated, refreshProfile]);

  useEffect(() => {
    if (!isAuthenticated) return;
    const refresh = () => {
      refreshProfile();
    };
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [isAuthenticated, refreshProfile]);

  let verificationGate = null;
  if (token && check?.token !== token)
    verificationGate = (
      <main className="email-check">
        {failed ? (
          <>
            <p>Unable to check your account.</p>
            <button
              onClick={() => {
                setFailed(false);
                refreshProfile();
              }}
            >
              Try again
            </button>{" "}
            <button onClick={logout}>Sign out</button>
          </>
        ) : (
          <p role="status">Checking your account…</p>
        )}
      </main>
    );
  else if (token && check?.pending)
    verificationGate = (
      <main className="email-check">
        <h1>Verify your email</h1>
        <p>
          Confirm your address or correct it below. To use a different address,
          enter your current password.
        </p>
        <EmailFlow
          key={token}
          purpose="account"
          current={check.email}
          token={token}
          cancel={logout}
          done={login}
        />
        <a href="/forgot-password">Recover an account</a>
      </main>
    );
  return (
    <ProfileContext.Provider
      value={{ verificationGate, userProfile, isLoading, refreshProfile }}
    >
      {children}
    </ProfileContext.Provider>
  );
};

export const useProfile = () => {
  const context = useContext(ProfileContext);
  if (context === undefined) {
    throw new Error("useProfile must be used within a ProfileProvider");
  }
  return context;
};

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from "react";
import { User } from "../types";

interface AuthContextType {
  token: string | null;
  user: User | null;
  isAuthenticated: boolean;
  login: (token: string, user: User) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const [token, setToken] = useState<string | null>(
    localStorage.getItem("connectwm-token"),
  );
  const [user, setUser] = useState<User | null>(() => {
    const savedUser = localStorage.getItem("connectwm-user");
    return savedUser ? JSON.parse(savedUser) : null;
  });

  const login = (newToken: string, newUser: User) => {
    localStorage.setItem("connectwm-user", JSON.stringify(newUser));
    localStorage.setItem("connectwm-token", newToken);
    setToken(newToken);
    setUser(newUser);
  };

  const sync = useCallback(() => {
    const latest = localStorage.getItem("connectwm-token");
    if (latest === token) return;
    const saved = localStorage.getItem("connectwm-user");
    setUser(latest && saved ? JSON.parse(saved) : null);
    setToken(latest);
  }, [token]);

  useEffect(() => {
    window.addEventListener("storage", sync);
    window.addEventListener("focus", sync);
    sync();
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("focus", sync);
    };
  }, [sync]);

  const logout = useCallback(() => {
    if (localStorage.getItem("connectwm-token") !== token) return sync();
    localStorage.removeItem("connectwm-token");
    localStorage.removeItem("connectwm-user");
    setToken(null);
    setUser(null);
  }, [sync, token]);

  const isAuthenticated = !!token;

  return (
    <AuthContext.Provider
      value={{ token, user, isAuthenticated, login, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

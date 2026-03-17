import { createContext, useContext, useState, useCallback } from "react";
import type { ReactNode } from "react";
import type { AuthState, User } from "../types";
import { fetchUserInfo } from "../api/authApi";

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);

  const login = useCallback(async (token: string) => {
    setAccessToken(token);
    const info = await fetchUserInfo(token);
    setUser(info);
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    setAccessToken(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, accessToken, isAuthenticated: !!user, login, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// Hook must live with context for correct encapsulation; allow export for react-refresh.
// eslint-disable-next-line react-refresh/only-export-components -- useAuth is the context consumer API
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api } from "../api/client.js";

const AuthContext = createContext(null);
const TOKEN_KEY = "stayora_access_token";

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));

  const signOut = useCallback(async (notifyApi = true) => {
    const activeToken = localStorage.getItem(TOKEN_KEY);
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
    if (notifyApi && activeToken) {
      try {
        await api("/auth/logout", { method: "POST", token: activeToken });
      } catch {
        // The local session is removed even if the API token has already expired.
      }
    }
  }, []);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    let active = true;
    api("/auth/me", { token })
      .then((result) => {
        if (active) setUser(result?.data?.user || null);
      })
      .catch(() => {
        if (active) {
          localStorage.removeItem(TOKEN_KEY);
          setToken(null);
          setUser(null);
        }
      })
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [token]);

  const signIn = useCallback(async (credentials) => {
    const result = await api("/auth/login", { method: "POST", body: credentials });
    const nextToken = result?.data?.token;
    if (!nextToken) throw new Error("The API did not return an access token.");
    localStorage.setItem(TOKEN_KEY, nextToken);
    setUser(result.data.user);
    setToken(nextToken);
    return result.data.user;
  }, []);

  const value = useMemo(() => ({
    user,
    token,
    loading,
    signIn,
    signOut,
    refreshUser: async () => {
      if (!token) return null;
      const result = await api("/auth/me", { token });
      const updatedUser = result?.data?.user || null;
      setUser(updatedUser);
      return updatedUser;
    },
  }), [user, token, loading, signIn, signOut]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}

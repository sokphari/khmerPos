import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { apiRequest } from "../lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isBooting, setIsBooting] = useState(true);

  useEffect(() => {
    async function bootAuth() {
      const savedToken = localStorage.getItem("auth_token");

      if (!savedToken) {
        setIsBooting(false);
        return;
      }

      try {
        const response = await apiRequest("/auth/me");
        setUser(response.data.user);
        localStorage.setItem("auth_user", JSON.stringify(response.data.user));
      } catch {
        localStorage.removeItem("auth_token");
        localStorage.removeItem("auth_user");
        setUser(null);
      } finally {
        setIsBooting(false);
      }
    }

    bootAuth();
  }, []);

  async function login({ email, password }) {
    const response = await apiRequest("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });

    const token = response.data.token;
    const loggedInUser = response.data.user;

    localStorage.setItem("auth_token", token);
    localStorage.setItem("auth_user", JSON.stringify(loggedInUser));
    setUser(loggedInUser);

    return loggedInUser;
  }

  async function logout() {
    try {
      await apiRequest("/auth/logout", {
        method: "POST",
      });
    } catch {
      // Ignore logout API failure and clear local session.
    }

    localStorage.removeItem("auth_token");
    localStorage.removeItem("auth_user");
    setUser(null);
  }

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isBooting,
      login,
      logout,
    }),
    [user, isBooting]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }

  return context;
}

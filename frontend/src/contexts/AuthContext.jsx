import { createContext, useContext, useEffect, useMemo, useState } from "react";

const AuthContext = createContext(null);

const demoUser = {
  id: 1,
  name: "Admin User",
  email: "admin@khmerpos.com",
  role: "Super Admin",
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isBooting, setIsBooting] = useState(true);

  useEffect(() => {
    const savedToken = localStorage.getItem("auth_token");
    const savedUser = localStorage.getItem("auth_user");

    if (savedToken && savedUser) {
      setUser(JSON.parse(savedUser));
    }

    setIsBooting(false);
  }, []);

  function login({ email, password }) {
    if (!email || !password) {
      throw new Error("Email and password are required.");
    }

    const token = "demo-token-for-local-development";

    localStorage.setItem("auth_token", token);
    localStorage.setItem("auth_user", JSON.stringify(demoUser));
    setUser(demoUser);

    return demoUser;
  }

  function logout() {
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

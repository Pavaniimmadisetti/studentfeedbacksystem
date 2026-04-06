import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { authApi } from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);       // { user_id, user_type, name }
  const [loading, setLoading] = useState(true);

  // Restore session on mount
  useEffect(() => {
    const token = localStorage.getItem("access_token");
    const stored = localStorage.getItem("user_info");
    if (token && stored) {
      try {
        setUser(JSON.parse(stored));
      } catch {
        localStorage.clear();
      }
    }
    setLoading(false);
  }, []);

  const login = useCallback(async (user_id, password) => {
    const { data } = await authApi.login(user_id, password);
    localStorage.setItem("access_token", data.access_token);
    const userInfo = {
      user_id: data.user_id,
      user_type: data.user_type,
      name: data.name,
    };
    localStorage.setItem("user_info", JSON.stringify(userInfo));
    setUser(userInfo);
    return data.user_type; // "Admin" | "Student"
  }, []);

  const logout = useCallback(() => {
    localStorage.clear();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

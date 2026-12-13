import { createContext, useCallback, useEffect, useState } from "react";
import { authService } from "../services/authService.js";
import {
  getAccessToken,
  registerAuthFailureHandler,
  setAccessToken,
} from "../services/api.js";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  const clearAuth = useCallback(() => {
    setAccessToken(null);
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    registerAuthFailureHandler(clearAuth);
  }, [clearAuth]);

  const restoreSession = useCallback(async () => {
    setLoading(true);
    try {
      const data = await authService.refresh();
      setAccessToken(data.accessToken);
      setToken(data.accessToken);
      setUser(data.user);
    } catch {
      clearAuth();
    } finally {
      setLoading(false);
    }
  }, [clearAuth]);

  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  const login = async (credentials) => {
    const data = await authService.login(credentials);
    setAccessToken(data.accessToken);
    setToken(data.accessToken);
    setUser(data.user);
    return data.user;
  };

  const register = async (payload) => {
    const data = await authService.register(payload);
    setAccessToken(data.accessToken);
    setToken(data.accessToken);
    setUser(data.user);
    return data.user;
  };

  const logout = async () => {
    try {
      if (getAccessToken()) {
        await authService.logout();
      }
    } finally {
      clearAuth();
    }
  };

  const refreshUser = async () => {
    const data = await authService.getProfile();
    setUser(data.user);
    return data.user;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        setUser,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

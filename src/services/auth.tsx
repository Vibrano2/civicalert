import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { ApiUser, api, getToken, isApiConfigured, setToken } from './apiClient';

interface AuthState {
  user: ApiUser | null;
  loading: boolean;
  apiConfigured: boolean;
  login: (email: string, password: string, totpCode?: string) => Promise<ApiUser>;
  /** Adopt a session issued by email-OTP verification. */
  adoptSession: (token: string, user: ApiUser) => void;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

// Default (no provider) = signed out, so Header/public pages render anywhere.
const AuthContext = createContext<AuthState>({
  user: null,
  loading: false,
  apiConfigured: isApiConfigured(),
  login: async () => {
    throw new Error('Auth provider missing');
  },
  adoptSession: () => undefined,
  logout: async () => undefined,
  refresh: async () => undefined,
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<ApiUser | null>(null);
  const [loading, setLoading] = useState<boolean>(!!getToken() && isApiConfigured());

  const refresh = useCallback(async () => {
    if (!getToken() || !isApiConfigured()) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      setUser(await api.me());
    } catch {
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const login = useCallback(async (email: string, password: string, totpCode?: string) => {
    const result = await api.login(email, password, totpCode);
    setToken(result.token);
    setUser(result.user);
    return result.user;
  }, []);

  const adoptSession = useCallback((token: string, sessionUser: ApiUser) => {
    setToken(token);
    setUser(sessionUser);
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      /* token is dropped locally regardless; server revocation is best-effort here */
    }
    setToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, loading, apiConfigured: isApiConfigured(), login, adoptSession, logout, refresh }}
    >
      {children}
    </AuthContext.Provider>
  );
};

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { ApiUser, api, isApiConfigured } from './api';
import { getToken, setToken } from './storage';

interface AuthState {
  user: ApiUser | null;
  loading: boolean;
  configured: boolean;
  signInWithToken: (token: string, user: ApiUser) => Promise<void>;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState>({
  user: null,
  loading: true,
  configured: isApiConfigured(),
  signInWithToken: async () => undefined,
  refresh: async () => undefined,
  signOut: async () => undefined,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<ApiUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!isApiConfigured()) {
      setUser(null);
      setLoading(false);
      return;
    }
    const token = await getToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      setUser(await api.me());
    } catch {
      // Expired/revoked token or offline: treat as signed out, keep token
      // only if it was a network failure is indistinguishable here, so
      // clear it to avoid a stuck half-session.
      await setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const signInWithToken = useCallback(async (token: string, nextUser: ApiUser) => {
    await setToken(token);
    setUser(nextUser);
  }, []);

  const signOut = useCallback(async () => {
    try {
      if (isApiConfigured()) await api.logout();
    } catch {
      /* token may already be revoked; local sign-out still proceeds */
    }
    await setToken(null);
    setUser(null);
  }, []);

  const value = useMemo<AuthState>(
    () => ({ user, loading, configured: isApiConfigured(), signInWithToken, refresh, signOut }),
    [user, loading, signInWithToken, refresh, signOut],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  return useContext(AuthContext);
}

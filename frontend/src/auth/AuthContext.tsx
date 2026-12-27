import { useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, setAuthToken, setUnauthorizedHandler } from '../api/client';
import type { LoginRequest, User } from '../api/types';

// The session is kept in localStorage so a page reload keeps the user signed in.
const STORAGE_KEY = 'dss.session';

interface Session {
  token: string;
  user: User;
}

interface AuthState {
  user: User | null;
  token: string | null;
  login: (req: LoginRequest) => Promise<User>;
  logout: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

function readSession(): Session | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const s = raw ? (JSON.parse(raw) as Session) : null;
    return s?.token && s.user?.role ? s : null;
  } catch {
    return null;
  }
}

function writeSession(s: Session | null) {
  try {
    if (s) localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // storage unavailable (private mode): the session lasts until reload
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [session, setSession] = useState<Session | null>(() => {
    const s = readSession();
    setAuthToken(s?.token ?? null);
    return s;
  });

  const logout = useCallback(() => {
    setAuthToken(null);
    writeSession(null);
    setSession(null);
    qc.clear();
  }, [qc]);

  const login = useCallback(async (req: LoginRequest) => {
    const res = await api.login(req);
    setAuthToken(res.token);
    writeSession(res);
    setSession(res);
    return res.user;
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  const value = useMemo(() => ({ user: session?.user ?? null, token: session?.token ?? null, login, logout }), [session, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

/** The signed-in user; only use inside protected routes. */
export function useUser(): User {
  const { user } = useAuth();
  if (!user) throw new Error('No signed-in user');
  return user;
}

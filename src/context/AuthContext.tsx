import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User as FirebaseUser } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase.ts';
import type { Apartment, AuthUser, ResidentProfile, Society, StaffProfile, UserRole } from '../types/parceltime.ts';

interface AuthContextValue {
  token: string | null;
  user: AuthUser | null;
  society: Society | null;
  residentProfile: ResidentProfile | null;
  apartment: Apartment | null;
  staffProfile: StaffProfile | null;
  unreadNotificationsCount: number;
  loading: boolean;
  authError: string | null;
  loginWithGoogle: () => Promise<AuthUser | null>;
  loginDemoRole: (role: UserRole) => Promise<AuthUser | null>;
  logout: () => Promise<void>;
  refreshProfile: (overrideToken?: string) => Promise<AuthUser | null>;
  apiFetch: <T>(url: string, options?: RequestInit, overrideToken?: string) => Promise<T>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [society, setSociety] = useState<Society | null>(null);
  const [residentProfile, setResidentProfile] = useState<ResidentProfile | null>(null);
  const [apartment, setApartment] = useState<Apartment | null>(null);
  const [staffProfile, setStaffProfile] = useState<StaffProfile | null>(null);
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const apiFetch = useCallback(
    async <T,>(url: string, options: RequestInit = {}, overrideToken?: string): Promise<T> => {
      const activeToken = overrideToken ?? token;
      const headers = new Headers(options.headers || {});
      if (!headers.has('Content-Type') && options.body) {
        headers.set('Content-Type', 'application/json');
      }
      if (activeToken) {
        headers.set('Authorization', `Bearer ${activeToken}`);
      }

      const res = await fetch(url, { ...options, headers });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || `Request failed (${res.status})`);
      }
      return data as T;
    },
    [token]
  );

  const refreshProfile = useCallback(
    async (overrideToken?: string): Promise<AuthUser | null> => {
      const activeToken = overrideToken ?? token;
      if (!activeToken) {
        setUser(null);
        setSociety(null);
        setResidentProfile(null);
        setApartment(null);
        setStaffProfile(null);
        setUnreadNotificationsCount(0);
        return null;
      }

      const data = await apiFetch<{
        user: AuthUser;
        society: Society | null;
        residentProfile: ResidentProfile | null;
        apartment: Apartment | null;
        staffProfile: StaffProfile | null;
        unreadNotificationsCount: number;
      }>('/api/auth/me', {}, activeToken);

      setUser(data.user);
      setSociety(data.society);
      setResidentProfile(data.residentProfile);
      setApartment(data.apartment);
      setStaffProfile(data.staffProfile);
      setUnreadNotificationsCount(data.unreadNotificationsCount || 0);
      return data.user;
    },
    [apiFetch, token]
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser: FirebaseUser | null) => {
      if (fbUser) {
        try {
          const idToken = await fbUser.getIdToken();
          setToken(idToken);
          await refreshProfile(idToken);
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Unable to verify Google account.';
          setAuthError(msg);
        }
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, [refreshProfile]);

  const loginWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleAuthProvider);
      const idToken = await cred.user.getIdToken();
      setToken(idToken);
      return await refreshProfile(idToken);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In was cancelled or failed.';
      setAuthError(msg);
      throw err;
    }
  }, [refreshProfile]);

  const loginDemoRole = useCallback(
    async (role: UserRole) => {
      setAuthError(null);
      const data = await apiFetch<{ token: string; role: UserRole }>('/api/auth/demo-session', {
        method: 'POST',
        body: JSON.stringify({ role }),
      });
      setToken(data.token);
      return await refreshProfile(data.token);
    },
    [apiFetch, refreshProfile]
  );

  const logout = useCallback(async () => {
    setToken(null);
    setUser(null);
    setSociety(null);
    setResidentProfile(null);
    setApartment(null);
    setStaffProfile(null);
    setUnreadNotificationsCount(0);
    setAuthError(null);
    if (auth.currentUser) {
      await signOut(auth).catch(() => {});
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        society,
        residentProfile,
        apartment,
        staffProfile,
        unreadNotificationsCount,
        loading,
        authError,
        loginWithGoogle,
        loginDemoRole,
        logout,
        refreshProfile,
        apiFetch,
        clearAuthError: () => setAuthError(null),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

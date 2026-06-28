'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  authLogin,
  authRegister,
  authRefresh,
  authLogout,
  setMemoryAccessToken,
  type AuthResponse,
  type User,
} from '@/services/api';
import { decodeToken } from '@/lib/auth';

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (login: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function userFromResponse(data: AuthResponse): User {
  setMemoryAccessToken(data.accessToken);
  return data.user;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  // On mount: silently try to restore session from the HttpOnly refresh cookie.
  // If the cookie is valid the server returns a fresh access token — no login required.
  useEffect(() => {
    authRefresh()
      .then(({ accessToken }) => {
        setMemoryAccessToken(accessToken);
        const payload = decodeToken(accessToken);
        if (payload) {
          setUser({
            id: payload.sub,
            login: payload.login,
            email: payload.email,
            role: payload.role as User['role'],
          });
        }
      })
      .catch(() => {
        // No valid cookie — user must log in
        setMemoryAccessToken(null);
      })
      .finally(() => setIsLoading(false));
  }, []);

  const login = async (email: string, password: string) => {
    const data = await authLogin(email, password);
    setUser(userFromResponse(data));
    router.push('/');
  };

  const register = async (loginStr: string, email: string, password: string) => {
    const data = await authRegister(loginStr, email, password);
    setUser(userFromResponse(data));
    router.push('/');
  };

  const logout = async () => {
    try {
      await authLogout(); // clears HttpOnly cookie on the server
    } finally {
      setMemoryAccessToken(null);
      setUser(null);
      router.push('/login');
    }
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

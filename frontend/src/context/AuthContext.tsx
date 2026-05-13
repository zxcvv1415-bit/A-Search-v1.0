import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as API from '../services/api';

type AuthState = {
  token: string | null;
  user: API.UserDTO | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string, role: 'user' | 'provider') => Promise<void>;
  logout: () => Promise<void>;
};

const AuthCtx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<API.UserDTO | null>(null);
  const [isLoading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const t = await AsyncStorage.getItem('auth.token');
        if (t) {
          setToken(t);
          const me = await API.getMe().catch(() => null);
          if (me) setUser(me);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const { accessToken, user } = await API.login(email, password);
    await AsyncStorage.setItem('auth.token', accessToken);
    setToken(accessToken);
    setUser(user);
  }, []);

  const register = useCallback(async (email: string, password: string, name: string, role: 'user' | 'provider') => {
    const { accessToken, user } = await API.register(email, password, name, role);
    await AsyncStorage.setItem('auth.token', accessToken);
    setToken(accessToken);
    setUser(user);
  }, []);

  const logout = useCallback(async () => {
    await AsyncStorage.removeItem('auth.token');
    setToken(null);
    setUser(null);
  }, []);

  return (
    <AuthCtx.Provider value={{ token, user, isLoading, login, register, logout }}>
      {children}
    </AuthCtx.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

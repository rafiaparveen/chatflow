'use client';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import http from '@/lib/http';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    http.get('/auth/me').then((r) => setUser(r.data.user)).catch(() => setUser(null)).finally(() => setLoading(false));
  }, []);

  const theme = user?.theme;
  useEffect(() => {
    if (!theme) return;
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try { localStorage.setItem('theme', theme); } catch {}
  }, [theme]);

  const login = useCallback(async (email, password) => {
    const { data } = await http.post('/auth/login', { email, password });
    setUser(data.user);
    router.replace('/');
  }, [router]);

  const register = useCallback(async (name, email, password) => {
    const { data } = await http.post('/auth/register', { name, email, password });
    setUser(data.user);
    router.replace('/');
  }, [router]);

  const logout = useCallback(async () => {
    try { await http.post('/auth/logout'); } catch {}
    setUser(null);
    router.replace('/login');
  }, [router]);

  const updateProfile = useCallback(async (patch) => {
    const { data } = await http.put('/auth/me', patch);
    setUser(data.user);
    return data.user;
  }, []);

  const updateUserLocal = useCallback((patch) => setUser((u) => (u ? { ...u, ...patch } : u)), []);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateProfile, updateUserLocal }}>
      {children}
    </AuthContext.Provider>
  );
}

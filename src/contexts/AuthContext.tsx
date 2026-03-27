import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { User, UserRole, DEMO_CREDENTIALS } from '@/data/mockData';

const API_BASE_URL = "http://localhost:8000";
const SESSION_KEY = 'agriguard_user';

interface AuthContextType {
  user: User | null;
  initialising: boolean;
  login: (role: UserRole, id: string, password: string) => boolean;
  loginBackend: (role: UserRole, phoneOrEmail: string, password: string) => Promise<boolean>;
  register: (role: string, name: string, phoneOrEmail: string, password: string, district: string, mandal: string, department: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [initialising, setInitialising] = useState(true);

  // ── Rehydrate session from localStorage on first mount ─────────────────────
  useEffect(() => {
    try {
      const stored = localStorage.getItem(SESSION_KEY);
      if (stored) {
        const parsed: User = JSON.parse(stored);
        setUser(parsed);
      }
    } catch {
      localStorage.removeItem(SESSION_KEY);
    } finally {
      setInitialising(false);
    }
  }, []);

  // ── Persist user to localStorage whenever it changes ──────────────────────
  useEffect(() => {
    if (initialising) return; // don't write during the initial read
    if (user) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  }, [user, initialising]);

  // ── Demo login (hardcoded credentials) ────────────────────────────────────
  const login = useCallback((role: UserRole, id: string, password: string): boolean => {
    const cred = DEMO_CREDENTIALS[role];
    if (cred.id === id && cred.password === password) {
      setUser(cred.user);
      return true;
    }
    return false;
  }, []);

  // ── Backend login (Supabase users table) ──────────────────────────────────
  const loginBackend = useCallback(async (role: UserRole, phoneOrEmail: string, password: string): Promise<boolean> => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role, phone_or_email: phoneOrEmail, password }),
      });
      const data = await response.json();
      if (data.success && data.user) {
        const authedUser: User = {
          id: data.user.id,
          name: data.user.name,
          nameTE: data.user.nameTE || data.user.name,
          role: data.user.role as UserRole,
          mandal: data.user.mandal || '',
        };
        setUser(authedUser);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Backend login error:', error);
      return false;
    }
  }, []);

  // ── Backend register ───────────────────────────────────────────────────────
  const register = useCallback(async (
    role: string, name: string, phoneOrEmail: string, password: string,
    district: string, mandal: string, department: string
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role, name, phone_or_email: phoneOrEmail, password, district, mandal, department }),
      });
      const data = await response.json();
      return { success: data.success, error: data.error };
    } catch (error) {
      console.error('Register error:', error);
      return { success: false, error: 'Network error. Is the backend running?' };
    }
  }, []);

  // ── Logout ─────────────────────────────────────────────────────────────────
  const logout = useCallback(() => {
    setUser(null);
    localStorage.removeItem(SESSION_KEY);
    window.location.href = '/login';
  }, []);

  return (
    <AuthContext.Provider value={{ user, initialising, login, loginBackend, register, logout, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};

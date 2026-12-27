import { createContext, useState, useCallback, useMemo, useEffect } from 'react';
import { AUTH_STORAGE_KEY } from '../constants';
import { authService } from '../services';

export const AuthContext = createContext(null);

function loadStoredUser() {
  try {
    const fromLocal = localStorage.getItem(AUTH_STORAGE_KEY);
    if (fromLocal) return JSON.parse(fromLocal);
    const fromSession = sessionStorage.getItem(AUTH_STORAGE_KEY);
    if (fromSession) return JSON.parse(fromSession);
    return null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(loadStoredUser);
  const [authLoading, setAuthLoading] = useState(false);

  useEffect(() => {
    const handleStorage = (e) => {
      if (e.key === AUTH_STORAGE_KEY) {
        setUser(loadStoredUser());
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const persistUser = useCallback((safeUser, remember = true) => {
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      sessionStorage.removeItem(AUTH_STORAGE_KEY);
      if (safeUser) {
        const serialized = JSON.stringify(safeUser);
        if (remember) {
          localStorage.setItem(AUTH_STORAGE_KEY, serialized);
        } else {
          sessionStorage.setItem(AUTH_STORAGE_KEY, serialized);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const login = useCallback(
    async (email, password, remember = true) => {
      setAuthLoading(true);
      try {
        const safeUser = await authService.login(email, password);
        setUser(safeUser);
        persistUser(safeUser, remember);
        return safeUser;
      } finally {
        setAuthLoading(false);
      }
    },
    [persistUser]
  );

  const register = useCallback(
    async (payload) => {
      setAuthLoading(true);
      try {
        const safeUser = await authService.register(payload);
        setUser(safeUser);
        persistUser(safeUser, true);
        return safeUser;
      } finally {
        setAuthLoading(false);
      }
    },
    [persistUser]
  );

  const logout = useCallback(() => {
    setUser(null);
    persistUser(null, true);
  }, [persistUser]);

  const updateUserProfile = useCallback(
    async (updates) => {
      if (!user) return null;
      const updated = await authService.updateProfile(user.id, updates);
      setUser(updated);
      const isRemembered = Boolean(localStorage.getItem(AUTH_STORAGE_KEY));
      persistUser(updated, isRemembered);
      return updated;
    },
    [user, persistUser]
  );

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      role: user?.role || null,
      authLoading,
      login,
      register,
      logout,
      updateUserProfile,
    }),
    [user, authLoading, login, register, logout, updateUserProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

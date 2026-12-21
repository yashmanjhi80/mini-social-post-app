import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('mini_social_user'));
    } catch (error) {
      return null;
    }
  });
  const [checkingSession, setCheckingSession] = useState(Boolean(localStorage.getItem('mini_social_token')));

  const saveSession = useCallback((data) => {
    localStorage.setItem('mini_social_token', data.token);
    localStorage.setItem('mini_social_user', JSON.stringify(data.user));
    setUser(data.user);
  }, []);

  const updateUser = useCallback((nextUser) => {
    localStorage.setItem('mini_social_user', JSON.stringify(nextUser));
    setUser(nextUser);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('mini_social_token');
    localStorage.removeItem('mini_social_user');
    setUser(null);
  }, []);

  useEffect(() => {
    if (!localStorage.getItem('mini_social_token')) {
      setCheckingSession(false);
      return;
    }
    api
      .me()
      .then((data) => {
        setUser(data.user);
        localStorage.setItem('mini_social_user', JSON.stringify(data.user));
      })
      .catch(() => logout())
      .finally(() => setCheckingSession(false));
  }, [logout]);

  const value = useMemo(
    () => ({
      user,
      checkingSession,
      login: async (payload) => saveSession(await api.login(payload)),
      register: async (payload) => saveSession(await api.register(payload)),
      updateUser,
      logout,
    }),
    [user, checkingSession, saveSession, updateUser, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}

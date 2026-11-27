import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import api, { getErrorMessage } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true);

  // On first load, ask the backend who this session belongs to (cookie based).
  useEffect(() => {
    let cancelled = false;
    api
      .get('/auth/me')
      .then((res) => {
        if (!cancelled) setUser(res.data.data);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setInitializing(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo(
    () => ({
      user,
      initializing,
      isAdmin: user?.role === 'admin',
      register: async (form) => {
        const res = await api.post('/auth/register', form);
        setUser(res.data.data);
        return res.data;
      },
      login: async (form) => {
        const res = await api.post('/auth/login', form);
        setUser(res.data.data);
        return res.data;
      },
      logout: async () => {
        try {
          await api.post('/auth/logout');
        } finally {
          setUser(null);
        }
      },
      refreshUser: async () => {
        const res = await api.get('/auth/me');
        setUser(res.data.data);
        return res.data.data;
      },
    }),
    [user, initializing]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
export { getErrorMessage };

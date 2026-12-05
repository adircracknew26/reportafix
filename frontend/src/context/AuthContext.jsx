import { createContext, useContext, useEffect, useState } from 'react';
import { api, getToken, setToken } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const cached = localStorage.getItem('rf_user');
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }

    api
      .me()
      .then((res) => {
        setUser(res.user);
        localStorage.setItem('rf_user', JSON.stringify(res.user));
      })
      .catch((err) => {
        // Si estamos offline mantenemos la sesión en caché; si es 401 limpiamos
        if (err.status === 401) {
          setUser(null);
          localStorage.removeItem('rf_user');
          setToken(null);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  async function login(email, password) {
    const res = await api.login({ email, password });
    setToken(res.token);
    setUser(res.user);
    localStorage.setItem('rf_user', JSON.stringify(res.user));
    return res.user;
  }

  async function register(payload) {
    const res = await api.register(payload);
    setToken(res.token);
    setUser(res.user);
    localStorage.setItem('rf_user', JSON.stringify(res.user));
    return res.user;
  }

  function logout() {
    setToken(null);
    setUser(null);
    localStorage.removeItem('rf_user');
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}

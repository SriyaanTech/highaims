import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../api.js';

const Ctx = createContext(null);
export const useAdmin = () => useContext(Ctx);

export function AdminProvider({ children }) {
  const [admin, setAdmin] = useState(undefined); // undefined = checking, null = logged out
  const [flash, setFlash] = useState(null);
  const [unread, setUnread] = useState(0);

  const refresh = useCallback(async () => {
    try {
      const d = await api('/auth/me');
      setAdmin(d.admin);
    } catch {
      setAdmin(null);
    }
  }, []);

  useEffect(() => {
    refresh();
    const out = () => setAdmin(null);
    const must = () => setAdmin((a) => (a ? { ...a, must_change_password: true } : a));
    window.addEventListener('hatc:logout', out);
    window.addEventListener('hatc:must-change', must);
    return () => {
      window.removeEventListener('hatc:logout', out);
      window.removeEventListener('hatc:must-change', must);
    };
  }, [refresh]);

  const login = async (username, password) => {
    const d = await api('/auth/login', { method: 'POST', body: { username, password } });
    setAdmin(d.admin);
    return d.admin;
  };

  const logout = async () => {
    await api('/auth/logout', { method: 'POST' }).catch(() => {});
    setAdmin(null);
  };

  const notify = useCallback((type, msg) => {
    setFlash({ type, msg, at: Date.now() });
  }, []);

  return (
    <Ctx.Provider value={{ admin, setAdmin, login, logout, flash, setFlash, notify, unread, setUnread, refresh }}>
      {children}
    </Ctx.Provider>
  );
}

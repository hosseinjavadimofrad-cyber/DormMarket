import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api, {
  migrateLegacyTokensOnce,
  getAccessToken,
  setAuthTokens,
  clearAuthTokens,
} from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = useCallback(async () => {
    migrateLegacyTokensOnce();
    const token = getAccessToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const { data } = await api.get('/accounts/me/');
      setUser(data);
    } catch {
      clearAuthTokens();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => fetchProfile());

    const handleLogoutEvent = () => setUser(null);
    window.addEventListener('auth-logout', handleLogoutEvent);
    return () => window.removeEventListener('auth-logout', handleLogoutEvent);
  }, [fetchProfile]);

  const login = async (phone_number, password) => {
    const { data } = await api.post('/token/', { phone_number, password });
    setAuthTokens(data.access, data.refresh);
    await fetchProfile();
  };

  const register = async (formData) => {
    const { data } = await api.post('/accounts/register/', formData);
    setAuthTokens(data.access, data.refresh);
    setUser(data.user);
  };

  const logout = () => {
    clearAuthTokens();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, fetchProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

// oxlint-disable-next-line react/only-export-components
export const useAuth = () => useContext(AuthContext);

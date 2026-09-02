import React, { createContext, useContext, useState, useEffect } from 'react';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

const AuthContext = createContext({
  user: null,
  token: null,
  isAuthenticated: false,
  loading: true,
  login: async () => { },
  register: async () => { },
  logout: () => { },
  saveReport: async () => { },
  fetchUserReport: async () => { },
});

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('goalwiser_token') || null);
  const [loading, setLoading] = useState(true);

  // Validate stored token on mount
  useEffect(() => {
    const initAuth = async () => {
      const storedToken = localStorage.getItem('goalwiser_token');
      if (!storedToken) {
        setLoading(false);
        return;
      }

      try {
        const res = await fetch(`${API_BASE_URL}/api/auth/me`, {
          headers: {
            Authorization: `Bearer ${storedToken}`,
          },
        });

        if (res.ok) {
          const userData = await res.json();
          setUser(userData);
          setToken(storedToken);
        } else {
          // Token is invalid/expired
          localStorage.removeItem('goalwiser_token');
          setToken(null);
          setUser(null);
        }
      } catch (err) {
        console.error('Failed to verify authentication session:', err);
      } finally {
        setLoading(false);
      }
    };

    initAuth();
  }, []);

  const login = async (email, password) => {
    const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.detail || 'Login failed. Please check your credentials.');
    }

    localStorage.setItem('goalwiser_token', data.access_token);
    setToken(data.access_token);
    setUser(data.user);
    if (data.user?.latest_report) {
      try {
        localStorage.setItem('goalwiser_last_report', JSON.stringify(data.user.latest_report));
      } catch (e) { }
    }
    return data.user;
  };

  const register = async (email, password, fullName) => {
    const res = await fetch(`${API_BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email,
        password,
        full_name: fullName,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.detail || 'Registration failed. Please try again.');
    }

    localStorage.setItem('goalwiser_token', data.access_token);
    setToken(data.access_token);
    setUser(data.user);
    return data.user;
  };

  const saveReport = async (report) => {
    try {
      if (report) {
        localStorage.setItem('goalwiser_last_report', JSON.stringify(report));
      }
      const currentToken = token || localStorage.getItem('goalwiser_token');
      if (currentToken && report) {
        const res = await fetch(`${API_BASE_URL}/api/auth/report`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${currentToken}`,
          },
          body: JSON.stringify({ report }),
        });
        if (res.ok) {
          const resData = await res.json();
          setUser((prev) => (prev ? { ...prev, has_report: true, latest_report: report } : prev));
          return resData;
        }
      }
    } catch (err) {
      console.warn('Could not persist report to backend:', err);
    }
  };

  const fetchUserReport = async () => {
    const currentToken = token || localStorage.getItem('goalwiser_token');
    if (!currentToken) return null;
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/report`, {
        headers: {
          Authorization: `Bearer ${currentToken}`,
        },
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.has_report && data?.report) {
          setUser((prev) => (prev ? { ...prev, has_report: true, latest_report: data.report } : prev));
          localStorage.setItem('goalwiser_last_report', JSON.stringify(data.report));
          return data.report;
        }
      }
    } catch (e) {
      console.warn('Failed to fetch user report:', e);
    }
    return null;
  };

  const logout = () => {
    localStorage.removeItem('goalwiser_token');
    localStorage.removeItem('goalwiser_last_report');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user,
        loading,
        login,
        register,
        logout,
        saveReport,
        fetchUserReport,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

export default AuthContext;

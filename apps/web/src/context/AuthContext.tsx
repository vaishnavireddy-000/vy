import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiClient } from '../api/client';
import { User, Role } from '../types';

interface AuthContextType {
  user: User | null;
  role: Role | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (credentials: { email: string; password: string }) => Promise<void>;
  register: (payload: any) => Promise<void>;
  logout: () => void;
  updateCurrentUser: (userData: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const savedUser = localStorage.getItem('medicare_user');
    const token = localStorage.getItem('medicare_access_token');
    if (savedUser && token) {
      try {
        setUser(JSON.parse(savedUser));
      } catch (e) {
        localStorage.removeItem('medicare_user');
      }
    }
    setIsLoading(false);
  }, []);

  const login = async (credentials: { email: string; password: string }) => {
    const res = await apiClient.post('/auth/login', credentials);
    const { accessToken, refreshToken, user: authUser } = res.data;

    localStorage.setItem('medicare_access_token', accessToken);
    localStorage.setItem('medicare_refresh_token', refreshToken);
    localStorage.setItem('medicare_user', JSON.stringify(authUser));

    setUser(authUser);
  };

  const register = async (payload: any) => {
    const res = await apiClient.post('/auth/register', payload);
    const { accessToken, refreshToken, user: authUser } = res.data;

    localStorage.setItem('medicare_access_token', accessToken);
    localStorage.setItem('medicare_refresh_token', refreshToken);
    localStorage.setItem('medicare_user', JSON.stringify(authUser));

    setUser(authUser);
  };

  const logout = () => {
    localStorage.removeItem('medicare_access_token');
    localStorage.removeItem('medicare_refresh_token');
    localStorage.removeItem('medicare_user');
    setUser(null);
  };

  const updateCurrentUser = (userData: Partial<User>) => {
    if (!user) return;
    const updated = { ...user, ...userData };
    setUser(updated);
    localStorage.setItem('medicare_user', JSON.stringify(updated));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.role || null,
        isAuthenticated: !!user,
        isLoading,
        login,
        register,
        logout,
        updateCurrentUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

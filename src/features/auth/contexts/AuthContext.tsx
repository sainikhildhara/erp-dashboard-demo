import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { AuthService, LoginCredentials, AuthResponse } from '@/features/auth/services/auth';
import { privilegeManager } from '@/features/rbac/services/privilegeManager';

interface AuthContextType {
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => void;
  token: string | null;
  username: string | null;
  privilegesLoaded: boolean;
  refreshPrivileges: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [username, setUsername] = useState<string | null>(null);
  const [privilegesLoaded, setPrivilegesLoaded] = useState(false);

  useEffect(() => {
    // Check if user is already authenticated on app load
    const checkAuth = async () => {
      const authToken = AuthService.getToken();
      const storedUsername = localStorage.getItem('constelli_username');
      if (authToken) {
        setIsAuthenticated(true);
        setToken(authToken);
        setUsername(storedUsername);
        
        // Initialize privileges for already authenticated user
        try {
          await privilegeManager.initialize();
          setPrivilegesLoaded(true);
        } catch (error) {
          console.error('Failed to initialize privileges on app load:', error);
          setPrivilegesLoaded(false);
        }
      }
      setIsLoading(false);
    };

    checkAuth();
  }, []);

  const login = async (credentials: LoginCredentials): Promise<void> => {
    setIsLoading(true);
    try {
      const response: AuthResponse = await AuthService.login(credentials);
      setIsAuthenticated(true);
      setToken(response.access_token);
      setUsername(credentials.username);
      // Store username in localStorage for persistence
      localStorage.setItem('constelli_username', credentials.username);
      
      // Initialize privileges after successful login
      try {
        await privilegeManager.initialize();
        setPrivilegesLoaded(true);
        console.log('Privileges loaded successfully after login');
      } catch (privilegeError) {
        console.error('Failed to load privileges after login:', privilegeError);
        setPrivilegesLoaded(false);
        // Don't throw error here - user can still use the app with limited functionality
      }
    } catch (error) {
      setIsAuthenticated(false);
      setToken(null);
      setUsername(null);
      setPrivilegesLoaded(false);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    AuthService.logout();
    setIsAuthenticated(false);
    setToken(null);
    setUsername(null);
    setPrivilegesLoaded(false);
    // Clear username from localStorage
    localStorage.removeItem('constelli_username');
    // Clear privilege manager data
    privilegeManager.clear();
  };

  const refreshPrivileges = async (): Promise<void> => {
    try {
      await privilegeManager.refreshUserPrivileges();
      setPrivilegesLoaded(true);
    } catch (error) {
      console.error('Failed to refresh privileges:', error);
      setPrivilegesLoaded(false);
      throw error;
    }
  };

  const value: AuthContextType = {
    isAuthenticated,
    isLoading,
    login,
    logout,
    token,
    username,
    privilegesLoaded,
    refreshPrivileges,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}; 
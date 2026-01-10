import { getApiUrl, API_CONFIG } from '@/shared/config/api';
import { mockLogin } from '@/shared/services/mockApiService';

export interface LoginCredentials {
  username: string;
  password: string;
}

export interface AuthResponse {
  access_token?: string;
  token_type?: string;
  expires_in?: number;
  error?: string;
  error_description?: string;
}

export class AuthError extends Error {
  status?: number;
  
  constructor(options: { message: string; status?: number }) {
    super(options.message);
    this.name = 'AuthError';
    this.status = options.status;
  }
}

export class AuthService {
  private static readonly TOKEN_KEY = 'constelli_access_token';
  private static readonly TOKEN_EXPIRY_KEY = 'constelli_token_expiry';

  static async login(credentials: LoginCredentials): Promise<AuthResponse> {
    try {
      // Use mock login service instead of real API
      const data = await mockLogin(credentials.username, credentials.password);
      
      // Store token and expiry time
      this.setToken(data.access_token, data.expires_in || 3600);
      
      return data;
    } catch (error) {
      console.error('Login error:', error);
      
      if (error instanceof AuthError) {
        throw error;
      }
      
      throw new AuthError({
        message: error instanceof Error ? error.message : 'Invalid User ID or password. Please check your credentials.',
      });
    }
  }

  static setToken(token: string, expiresIn: number): void {
    localStorage.setItem(this.TOKEN_KEY, token);
    const expiryTime = Date.now() + (expiresIn * 1000);
    localStorage.setItem(this.TOKEN_EXPIRY_KEY, expiryTime.toString());
  }

  static getToken(): string | null {
    const token = localStorage.getItem(this.TOKEN_KEY);
    const expiry = localStorage.getItem(this.TOKEN_EXPIRY_KEY);
    
    if (!token || !expiry) {
      return null;
    }
    
    if (Date.now() > parseInt(expiry)) {
      this.clearToken();
      return null;
    }
    
    return token;
  }

  static clearToken(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.TOKEN_EXPIRY_KEY);
  }

  static isAuthenticated(): boolean {
    return this.getToken() !== null;
  }

  static logout(): void {
    this.clearToken();
  }

  static getAuthHeaders(): Record<string, string> {
    const token = this.getToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  }
}


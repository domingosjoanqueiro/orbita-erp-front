import axios, { AxiosInstance, AxiosError, InternalAxiosRequestConfig } from 'axios';
import { env } from '@/shared/config/env';

const API_URL = env.api.url;
const API_TIMEOUT = env.api.timeout;

// Chaves para diferentes tipos de autenticação
export const TOKEN_KEYS = {
    platform: 'platformAccessToken',
    platformRefresh: 'platformRefreshToken',
    company: 'accessTokenorbitavisionapi@2026',
    companyRefresh: 'refreshTokenorbitavisionapi@2026',

} as const;

export type AuthType = 'platform' | 'company';

// Validade dos cookies de sessão lidos pelo proxy do Next (igual à dos tokens da API: 7 dias)
export const SESSION_COOKIE_MAX_AGE = 60 * 60 * 24 * 7;

// Cada pedido leva o tipo de sessão que deve usar (evita trocas entre pedidos simultâneos)
declare module 'axios' {
  interface AxiosRequestConfig {
    authType?: AuthType;
  }
}

export interface ApiResponse<T = any> {
  success: boolean;
  data: T;
  message?: string;
  errors?: any;
}

export interface ApiError {
  message: string;
  code?: string;
  status?: number;
}

class ApiClient {
  private client: AxiosInstance;
  private authType: AuthType = 'company';

  constructor() {
    this.client = axios.create({
      baseURL: API_URL,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-App-Version': env.app.version,
      },
      timeout: API_TIMEOUT,
    });

    this.setupInterceptors();
  }

  // Definir o tipo de autenticação
  setAuthType(type: AuthType) {
    this.authType = type;
  }

  getAuthType(): AuthType {
    return this.authType;
  }

  private setupInterceptors() {
    // Request interceptor
    this.client.interceptors.request.use(
      (config: InternalAxiosRequestConfig) => {
        const token = this.getAccessToken(config.authType);
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor
    this.client.interceptors.response.use(
      (response) => response,
      async (error: AxiosError) => {
        const originalRequest = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
        const authType: AuthType = originalRequest?.authType ?? this.authType;

        const refreshPath = authType === 'platform'
          ? '/system/auth/refresh'
          : '/auth/refresh';
        // 401 de login, renovação ou senha atual errada são respostas normais, não sessão expirada
        const isAuthRequest = typeof originalRequest?.url === 'string'
          && /\/auth\/(login|refresh)|\/change-password/.test(originalRequest.url);

        if (error.response?.status === 401 && originalRequest && !originalRequest._retry && !isAuthRequest) {
          originalRequest._retry = true;
          try {
            const refreshToken = this.getRefreshToken(authType);
            if (refreshToken) {
              const response = await this.client.post(refreshPath, { refreshToken }, { authType });
              // A API responde { success, message, data: { accessToken, refreshToken } }
              const tokens = response.data?.data ?? response.data;
              const accessToken: string | undefined = tokens?.accessToken;
              if (!accessToken) {
                throw new Error('Resposta de renovação de sessão inválida');
              }
              this.setAccessToken(accessToken, authType);
              if (tokens.refreshToken) {
                this.setRefreshToken(tokens.refreshToken, authType);
              }
              originalRequest.headers.Authorization = `Bearer ${accessToken}`;
              return this.client(originalRequest);
            }
            // Sem refresh token não há como renovar: termina a sessão
            throw new Error('Sessão expirada');
          } catch {
            this.clearTokens(authType);
            if (typeof window !== 'undefined') {
              const loginPath = authType === 'platform'
                ? '/platform-login' 
                : '/login';
              window.location.href = loginPath;
            }
          }
        }
        return Promise.reject(error);
      }
    );
  }

  private getAccessToken(authType: AuthType = this.authType): string | null {
    if (typeof window !== 'undefined') {
      const key = authType === 'platform'
        ? TOKEN_KEYS.platform 
        : TOKEN_KEYS.company;
      return localStorage.getItem(key);
    }
    return null;
  }

  private getRefreshToken(authType: AuthType = this.authType): string | null {
    if (typeof window !== 'undefined') {
      const key = authType === 'platform'
        ? TOKEN_KEYS.platformRefresh 
        : TOKEN_KEYS.companyRefresh;
      return localStorage.getItem(key);
    }
    return null;
  }

  private setAccessToken(token: string, authType: AuthType = this.authType): void {
    if (typeof window !== 'undefined') {
      const key = authType === 'platform'
        ? TOKEN_KEYS.platform
        : TOKEN_KEYS.company;
      localStorage.setItem(key, token);
      // O middleware do Next valida a sessão pelo cookie
      document.cookie = `${key}=${token}; path=/; max-age=${SESSION_COOKIE_MAX_AGE}; SameSite=Lax`;
    }
  }

  private setRefreshToken(token: string, authType: AuthType = this.authType): void {
    if (typeof window !== 'undefined') {
      const key = authType === 'platform'
        ? TOKEN_KEYS.platformRefresh
        : TOKEN_KEYS.companyRefresh;
      localStorage.setItem(key, token);
      document.cookie = `${key}=${token}; path=/; max-age=${SESSION_COOKIE_MAX_AGE}; SameSite=Lax`;
    }
  }

  private clearTokens(authType: AuthType = this.authType): void {
    if (typeof window !== 'undefined') {
      const tokenKey = authType === 'platform'
        ? TOKEN_KEYS.platform
        : TOKEN_KEYS.company;
      const refreshKey = authType === 'platform'
        ? TOKEN_KEYS.platformRefresh 
        : TOKEN_KEYS.companyRefresh;
      
      localStorage.removeItem(tokenKey);
      localStorage.removeItem(refreshKey);
      localStorage.removeItem(authType === 'platform' ? 'platformUser' : 'userorbitavisionapi@2026');
      // Sem isto o proxy continuaria a ver uma sessão e reenviaria /login -> /dashboard em ciclo
      document.cookie = `${tokenKey}=; path=/; max-age=0`;
      document.cookie = `${refreshKey}=; path=/; max-age=0`;
    }
  }

  getClient(): AxiosInstance {
    return this.client;
  }
}

export const apiClient = new ApiClient();
export const api = apiClient.getClient();
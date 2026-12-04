const API_BASE = import.meta.env.VITE_API_URL || '/api';

let accessToken: string | null = localStorage.getItem('splitsmart_token');

export function setAccessToken(token: string | null) {
  accessToken = token;
  if (token) {
    localStorage.setItem('splitsmart_token', token);
  } else {
    localStorage.removeItem('splitsmart_token');
  }
}

export function getAccessToken(): string | null {
  return accessToken;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}

let isRefreshing = false;
let refreshSubscribers: ((token: string) => void)[] = [];

function onRefreshed(token: string) {
  refreshSubscribers.forEach((callback) => callback(token));
  refreshSubscribers = [];
}

export async function apiRequest<T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE}${endpoint}`;
  const headers = new Headers(options.headers || {});

  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  if (accessToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: 'include', // sends httpOnly refreshToken cookie
  });

  // Handle 401 Unauthorized with token refresh
  if (response.status === 401 && !endpoint.includes('/auth/login') && !endpoint.includes('/auth/refresh')) {
    if (!isRefreshing) {
      isRefreshing = true;
      try {
        const refreshRes = await fetch(`${API_BASE}/auth/refresh`, {
          method: 'POST',
          credentials: 'include',
        });
        const refreshData: ApiResponse = await refreshRes.json();

        if (refreshRes.ok && refreshData.success) {
          const newToken = refreshData.data.accessToken;
          setAccessToken(newToken);
          onRefreshed(newToken);
          isRefreshing = false;

          // Retry initial request with new token
          headers.set('Authorization', `Bearer ${newToken}`);
          const retryRes = await fetch(url, { ...options, headers, credentials: 'include' });
          const retryData: ApiResponse<T> = await retryRes.json();
          if (!retryData.success) {
            throw new Error(retryData.error?.message || 'Request failed');
          }
          return retryData.data;
        } else {
          setAccessToken(null);
          isRefreshing = false;
          window.location.href = '/login';
          throw new Error('Session expired. Please log in again.');
        }
      } catch (err) {
        setAccessToken(null);
        isRefreshing = false;
        throw err;
      }
    } else {
      // Wait for refresh to complete
      return new Promise<T>((resolve, reject) => {
        refreshSubscribers.push(async (newToken: string) => {
          try {
            headers.set('Authorization', `Bearer ${newToken}`);
            const retryRes = await fetch(url, { ...options, headers, credentials: 'include' });
            const retryData: ApiResponse<T> = await retryRes.json();
            if (!retryData.success) {
              reject(new Error(retryData.error?.message || 'Request failed'));
            } else {
              resolve(retryData.data);
            }
          } catch (e) {
            reject(e);
          }
        });
      });
    }
  }

  const data: ApiResponse<T> = await response.json();

  if (!response.ok || !data.success) {
    const errorMsg = data.error?.message || `Request failed with status ${response.status}`;
    const error = new Error(errorMsg);
    (error as any).details = data.error?.details;
    (error as any).code = data.error?.code;
    (error as any).status = response.status;
    throw error;
  }

  return data.data;
}

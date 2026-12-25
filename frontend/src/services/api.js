import axios from 'axios';
import { getSafeHttpStatusMessage, isHtmlResponseString } from '../utils/helpers';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const ACCESS_KEY = 'access_token';
const REFRESH_KEY = 'refresh_token';

/**
 * انتقال یک‌باره و تمیز توکن‌های قدیمی از localStorage به sessionStorage تب جاری
 * تا از این پس هر تب مرورگر نشست کاملاً مستقل داشته باشد (ورود هم‌زمان ادمین + چند دانشجو).
 */
export const migrateLegacyTokensOnce = () => {
  try {
    const hasSession = Boolean(sessionStorage.getItem(ACCESS_KEY));
    if (!hasSession) {
      const legacyAccess = localStorage.getItem(ACCESS_KEY);
      const legacyRefresh = localStorage.getItem(REFRESH_KEY);
      if (legacyAccess) {
        sessionStorage.setItem(ACCESS_KEY, legacyAccess);
        if (legacyRefresh) {
          sessionStorage.setItem(REFRESH_KEY, legacyRefresh);
        }
        localStorage.removeItem(ACCESS_KEY);
        localStorage.removeItem(REFRESH_KEY);
      }
    }
  } catch {}
};

export const getAccessToken = () => {
  try {
    return sessionStorage.getItem(ACCESS_KEY);
  } catch {
    return null;
  }
};

export const getRefreshToken = () => {
  try {
    return sessionStorage.getItem(REFRESH_KEY);
  } catch {
    return null;
  }
};

export const setAuthTokens = (access, refresh) => {
  try {
    if (access) sessionStorage.setItem(ACCESS_KEY, access);
    if (refresh) sessionStorage.setItem(REFRESH_KEY, refresh);
  } catch {}
};

export const clearAuthTokens = () => {
  try {
    sessionStorage.removeItem(ACCESS_KEY);
    sessionStorage.removeItem(REFRESH_KEY);
  } catch {}
};

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/token/')
    ) {
      originalRequest._retry = true;
      const refreshToken = getRefreshToken();

      if (refreshToken) {
        try {
          const res = await axios.post(`${API_BASE_URL}/token/refresh/`, {
            refresh: refreshToken,
          });
          const newAccess = res.data.access;
          setAuthTokens(newAccess, null);
          originalRequest.headers.Authorization = `Bearer ${newAccess}`;
          return api(originalRequest);
        } catch {
          clearAuthTokens();
          window.dispatchEvent(new Event('auth-logout'));
        }
      }
    }

    // جلوگیری قطعی از نشت صفحات HTML وب‌سرور/فایروال (مثل 403 WAF یا 502) به کامپوننت‌ها و Toast
    if (error.response && typeof error.response.data === 'string' && isHtmlResponseString(error.response.data)) {
      error.response.data = {
        detail: getSafeHttpStatusMessage(
          error.response.status,
          'خطایی در ارتباط با سرور رخ داد. لطفاً دوباره تلاش کنید.'
        ),
      };
    }

    return Promise.reject(error);
  }
);

export default api;

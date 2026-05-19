import axios, {
  AxiosError,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from "axios";

const baseURL = import.meta.env.VITE_API_URL || "http://localhost:8000";

export const ACCESS_KEY = "cp_access";
export const REFRESH_KEY = "cp_refresh";

export const api = axios.create({ baseURL });

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = localStorage.getItem(ACCESS_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshing: Promise<string | null> | null = null;

async function refreshAccess(): Promise<string | null> {
  const refresh = localStorage.getItem(REFRESH_KEY);
  if (!refresh) return null;
  try {
    const res = await axios.post(`${baseURL}/api/auth/refresh/`, { refresh });
    const newAccess = res.data.access as string;
    localStorage.setItem(ACCESS_KEY, newAccess);
    return newAccess;
  } catch {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
    return null;
  }
}

api.interceptors.response.use(
  (r) => r,
  async (error: AxiosError) => {
    const original = error.config as AxiosRequestConfig & {
      _retried?: boolean;
    };
    const status = error.response?.status;
    const isAuthCall = original?.url?.includes("/api/auth/");

    if (status === 401 && original && !original._retried && !isAuthCall) {
      original._retried = true;
      if (!refreshing) refreshing = refreshAccess();
      const newToken = await refreshing;
      refreshing = null;
      if (newToken) {
        original.headers = original.headers ?? {};
        (original.headers as Record<string, string>).Authorization =
          `Bearer ${newToken}`;
        return api(original);
      }
      window.dispatchEvent(new Event("cp:logout"));
    }
    return Promise.reject(error);
  },
);

export function apiError(e: unknown, fallback = "Something went wrong"): string {
  const err = e as AxiosError<Record<string, unknown>>;
  const data = err.response?.data;
  if (typeof data === "string") return data;
  if (data && typeof data === "object") {
    const detail = (data as { detail?: string }).detail;
    if (detail) return detail;
    const first = Object.values(data)[0];
    if (Array.isArray(first)) return String(first[0]);
    if (typeof first === "string") return first;
  }
  return fallback;
}

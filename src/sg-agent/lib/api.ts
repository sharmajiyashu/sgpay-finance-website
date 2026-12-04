import axios, {
  type AxiosInstance,
  type AxiosRequestConfig,
} from "axios";
import { AGENT_API_PATHS, API_CONFIG } from "@/lib/config/env";

const BASE_URL = API_CONFIG.agent;

const TOKEN_EXPIRY_MS = 6 * 60 * 60 * 1000;
const TOKEN_KEY = "sgAgentToken";
const TOKEN_EXPIRY_KEY = "sgAgentTokenExpiry";
const AUTH_USER_KEY = "sgAgentAuthUser";

export interface AuthUser {
  name?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  userRole?: string;
  roleName?: string;
  [key: string]: unknown;
}

interface ResponseWrapper<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

function toErrorMessage(value: unknown, fallback = "Request failed"): string {
  if (typeof value === "string" && value.trim().length > 0) return value;
  if (value == null) return fallback;
  if (typeof value === "object") {
    try {
      const json = JSON.stringify(value);
      return json && json !== "{}" ? json : fallback;
    } catch {
      return fallback;
    }
  }
  return String(value).trim().length > 0 ? String(value) : fallback;
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) return null;
  const expiry = localStorage.getItem(TOKEN_EXPIRY_KEY);
  if (expiry) {
    const expiryMs = Number(expiry);
    if (!Number.isNaN(expiryMs) && Date.now() >= expiryMs) {
      clearToken();
      return null;
    }
  }
  return token;
}

export const api: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: API_CONFIG.timeout,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    const wrapped = response.data as ResponseWrapper<unknown>;
    if (wrapped && typeof wrapped.success === "boolean" && !wrapped.success) {
      return Promise.reject(new Error(toErrorMessage(wrapped.error, "Request failed")));
    }
    return response;
  },
  (error) => {
    const status = error.response?.status;
    const data = error.response?.data as ResponseWrapper<unknown> | undefined;
    const message = toErrorMessage(data?.error ?? error?.message, "Request failed");
    if (status === 401 && typeof window !== "undefined") {
      clearToken();
      window.location.href = "/login";
    }
    return Promise.reject(new Error(message));
  }
);

export async function get<T = unknown>(url: string, config?: AxiosRequestConfig): Promise<T> {
  const { data } = await api.get<ResponseWrapper<T>>(url, config);
  if (data.success && data.data !== undefined) return data.data as T;
  throw new Error(data.error ?? "Request failed");
}

export async function patch<T = unknown>(
  url: string,
  body?: unknown,
  config?: AxiosRequestConfig
): Promise<T> {
  const { data } = await api.patch<ResponseWrapper<T>>(url, body, config);
  if (data.success && data.data !== undefined) return data.data as T;
  throw new Error(data.error ?? "Request failed");
}

export async function post<T = unknown>(
  url: string,
  body?: unknown,
  config?: AxiosRequestConfig
): Promise<T> {
  const { data } = await api.post<ResponseWrapper<T>>(url, body, config);
  if (data.success && data.data !== undefined) return data.data as T;
  throw new Error(data.error ?? "Request failed");
}

export async function postForm<T = unknown>(
  url: string,
  formData: FormData,
  config?: AxiosRequestConfig
): Promise<T> {
  const { data } = await api.post<ResponseWrapper<T>>(url, formData, {
    timeout: Math.max(API_CONFIG.timeout, 60000),
    ...config,
    headers: {
      "Content-Type": undefined as unknown as string,
      ...(config?.headers ?? {}),
    },
  });
  if (data.success && data.data !== undefined) return data.data as T;
  throw new Error(data.error ?? "Request failed");
}

export function setToken(token: string): void {
  if (typeof window !== "undefined") {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(TOKEN_EXPIRY_KEY, String(Date.now() + TOKEN_EXPIRY_MS));
  }
}

export function clearToken(): void {
  if (typeof window !== "undefined") {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(TOKEN_EXPIRY_KEY);
    localStorage.removeItem(AUTH_USER_KEY);
  }
}

export function getAuthUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(AUTH_USER_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function setAuthUser(user: AuthUser): void {
  if (typeof window !== "undefined") {
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
  }
}

export { AGENT_API_PATHS, API_CONFIG };

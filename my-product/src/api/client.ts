import axios, { isAxiosError } from 'axios';
import type { Product, ProductInput } from '../types/product';
import type { AuthResponse, User } from '../types/auth';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:5000/api';

/* ------------------------------------------------------------------ */
/* Token + user storage                                                */
/*                                                                     */
/* On login/register the API returns a JWT. We keep it in localStorage */
/* so the session survives refreshes, and send it as a Bearer token on */
/* every request. The cached user lets the UI render instantly before  */
/* /auth/me confirms the session.                                      */
/* ------------------------------------------------------------------ */

const TOKEN_KEY = 'pv_token';
const USER_KEY = 'pv_user';

function safeGet(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // storage unavailable (private mode, etc.)
  }
}

function safeSet(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* ignore — token stays in memory for this tab */
  }
}

function safeRemove(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

let authToken: string | null = safeGet(TOKEN_KEY);

export function hasToken(): boolean {
  return authToken !== null;
}

export function loadStoredUser(): User | null {
  const raw = safeGet(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

function storeAuth(res: AuthResponse): AuthResponse {
  authToken = res.token;
  safeSet(TOKEN_KEY, res.token);
  safeSet(USER_KEY, JSON.stringify(res.user));
  return res;
}

export function clearAuth(): void {
  authToken = null;
  safeRemove(TOKEN_KEY);
  safeRemove(USER_KEY);
}

/* ------------------------------------------------------------------ */
/* Axios instance                                                      */
/* ------------------------------------------------------------------ */

const api = axios.create({ baseURL: API_URL });

api.interceptors.request.use((config) => {
  if (authToken) {
    config.headers.set('Authorization', `Bearer ${authToken}`);
  }
  return config;
});

// Let the app react when a token is rejected (expired / invalid).
let onUnauthorized: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorized = handler;
}

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (isAxiosError(error) && error.response?.status === 401 && authToken) {
      clearAuth();
      onUnauthorized?.();
    }
    return Promise.reject(error);
  },
);

/** Pull a friendly message out of an unknown error (Axios or otherwise). */
export function apiErrorMessage(err: unknown, fallback = 'Something went wrong.'): string {
  if (isAxiosError(err)) {
    const data = err.response?.data as { error?: string } | undefined;
    return data?.error ?? err.message ?? fallback;
  }
  return err instanceof Error ? err.message : fallback;
}

/* ------------------------------------------------------------------ */
/* Auth endpoints                                                      */
/* ------------------------------------------------------------------ */

export async function register(
  name: string,
  email: string,
  password: string,
): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>('/auth/register', { name, email, password });
  return storeAuth(data);
}

export async function login(email: string, password: string): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>('/auth/login', { email, password });
  return storeAuth(data);
}

export async function fetchMe(): Promise<User> {
  const { data } = await api.get<{ user: User }>('/auth/me');
  return data.user;
}

/* ------------------------------------------------------------------ */
/* Product endpoints                                                   */
/* ------------------------------------------------------------------ */

export async function fetchProducts(): Promise<Product[]> {
  const { data } = await api.get<Product[]>('/products');
  return data;
}

export async function uploadImage(file: File): Promise<string> {
  const form = new FormData();
  form.append('image', file);
  const { data } = await api.post<{ url: string }>('/upload', form);
  return data.url;
}

export async function createProduct(input: ProductInput): Promise<Product> {
  const { data } = await api.post<Product>('/products', input);
  return data;
}

export async function updateProduct(id: string, input: ProductInput): Promise<Product> {
  const { data } = await api.put<Product>(`/products/${id}`, input);
  return data;
}

export async function deleteProduct(id: string): Promise<void> {
  await api.delete(`/products/${id}`);
}

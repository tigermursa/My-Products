import axios, { isAxiosError } from 'axios';
import type { Product, ProductInput } from '../types/product';
import type { AuthResponse, User } from '../types/auth';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:5000/api';

/* ------------------------------------------------------------------ */
/* Token + user storage                                                */
/*                                                                     */
/* On login/register the API returns a JWT. "Remember me" keeps it in  */
/* localStorage (survives browser restarts); otherwise it goes in      */
/* sessionStorage (cleared when the tab/browser closes). Either way we  */
/* send it as a Bearer token on every request. The cached user lets the */
/* UI render instantly before /auth/me confirms the session.           */
/* ------------------------------------------------------------------ */

const TOKEN_KEY = 'pv_token';
const USER_KEY = 'pv_user';

function availableStores(): Storage[] {
  const list: Storage[] = [];
  try {
    list.push(window.localStorage);
  } catch {
    /* storage unavailable (private mode, etc.) */
  }
  try {
    list.push(window.sessionStorage);
  } catch {
    /* ignore */
  }
  return list;
}

function readStored(key: string): string | null {
  for (const store of availableStores()) {
    try {
      const value = store.getItem(key);
      if (value !== null) return value;
    } catch {
      /* ignore */
    }
  }
  return null;
}

function removeStored(key: string): void {
  for (const store of availableStores()) {
    try {
      store.removeItem(key);
    } catch {
      /* ignore */
    }
  }
}

let authToken: string | null = readStored(TOKEN_KEY);

export function hasToken(): boolean {
  return authToken !== null;
}

export function loadStoredUser(): User | null {
  const raw = readStored(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

function storeAuth(res: AuthResponse, remember: boolean): AuthResponse {
  authToken = res.token;
  // Drop any copy in the other store, then write to the chosen one.
  removeStored(TOKEN_KEY);
  removeStored(USER_KEY);
  try {
    const target = remember ? window.localStorage : window.sessionStorage;
    target.setItem(TOKEN_KEY, res.token);
    target.setItem(USER_KEY, JSON.stringify(res.user));
  } catch {
    /* ignore — token stays in memory for this tab */
  }
  return res;
}

export function clearAuth(): void {
  authToken = null;
  removeStored(TOKEN_KEY);
  removeStored(USER_KEY);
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
    const data = err.response?.data as { message?: string; error?: string } | undefined;
    return data?.message ?? data?.error ?? err.message ?? fallback;
  }
  return err instanceof Error ? err.message : fallback;
}

/* ------------------------------------------------------------------ */
/* Auth endpoints                                                      */
/* ------------------------------------------------------------------ */

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  securityQuestion: string;
  securityAnswer: string;
  remember: boolean;
}

export async function register(input: RegisterInput): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>('/auth/register', input);
  return storeAuth(data, input.remember);
}

export async function login(
  email: string,
  password: string,
  remember: boolean,
): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>('/auth/login', { email, password, remember });
  return storeAuth(data, remember);
}

export async function fetchMe(): Promise<User> {
  const { data } = await api.get<{ user: User }>('/auth/me');
  return data.user;
}

/** Step 1 of password recovery: look up the security question set for an email. */
export async function fetchSecurityQuestion(email: string): Promise<string> {
  const { data } = await api.post<{ question: string }>('/auth/forgot/question', { email });
  return data.question;
}

export interface ResetInput {
  email: string;
  answer: string;
  password: string;
  remember: boolean;
}

/** Step 2 of password recovery: verify the answer, set a new password, sign in. */
export async function resetPassword(input: ResetInput): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>('/auth/reset', input);
  return storeAuth(data, input.remember);
}

/* ------------------------------------------------------------------ */
/* Product endpoints                                                   */
/* ------------------------------------------------------------------ */

export async function fetchProducts(signal?: AbortSignal): Promise<Product[]> {
  const { data } = await api.get<Product[]>('/products', { signal });
  return data;
}

/** Best-effort server-side cookie clear (no-op when cookie auth is off). */
export async function apiLogout(): Promise<void> {
  try {
    await api.post('/auth/logout');
  } catch {
    /* Bearer token is discarded client-side regardless */
  }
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

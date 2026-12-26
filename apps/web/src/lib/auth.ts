import { apiFetch } from "./api";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: "user" | "admin";
}
interface AuthResponse {
  success: boolean;
  accessToken: string;
  refreshToken: string;
  tokenType: "Bearer";
  expiresIn: string;
  user: AuthUser;
}

interface ApiMessageResponse {
  success: boolean;
  message: string;
}

const ACCESS_TOKEN_KEY = "cinplex_access_token";
const REFRESH_TOKEN_KEY = "cinplex_refresh_token";
const USER_KEY = "cinplex_user";

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function notifyAuthChanged(): void {
  if (isBrowser()) {
    window.dispatchEvent(new Event("cinplex-auth-changed"));
  }
}

function saveAuth(data: {
  accessToken: string;
  refreshToken: string;
  user?: AuthUser;
}): void {
  if (!isBrowser()) return;

  sessionStorage.setItem(ACCESS_TOKEN_KEY, data.accessToken);
  sessionStorage.setItem(REFRESH_TOKEN_KEY, data.refreshToken);

  if (data.user) {
    sessionStorage.setItem(USER_KEY, JSON.stringify(data.user));
  }

  notifyAuthChanged();
}

export function getAccessToken(): string | null {
  if (!isBrowser()) return null;

  return sessionStorage.getItem(ACCESS_TOKEN_KEY);
}

export function getRefreshToken(): string | null {
  if (!isBrowser()) return null;

  return sessionStorage.getItem(REFRESH_TOKEN_KEY);
}

export function getCurrentUser(): AuthUser | null {
  if (!isBrowser()) return null;

  const storedUser = sessionStorage.getItem(USER_KEY);

  if (!storedUser) return null;

  try {
    return JSON.parse(storedUser) as AuthUser;
  } catch {
    sessionStorage.removeItem(USER_KEY);
    return null;
  }
}

export function isAuthenticated(): boolean {
  return Boolean(getAccessToken());
}

export async function login(
  email: string,
  password: string,
): Promise<AuthResponse> {
  const response = await apiFetch<AuthResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify({
      email: email.trim().toLowerCase(),
      password,
    }),
  });

  if (
    !response.success ||
    !response.accessToken ||
    !response.refreshToken ||
    !response.user
  ) {
    throw new Error("Invalid login response from server.");
  }

  saveAuth(response);

  return response;
}

export async function logout(): Promise<void> {
  const refreshToken = getRefreshToken();

  try {
    if (refreshToken) {
      await apiFetch<ApiMessageResponse>("/auth/logout", {
        method: "POST",
        body: JSON.stringify({ refreshToken }),
      });
    }
  } finally {
    clearAuth();
  }
}

export function clearAuth(): void {
  if (!isBrowser()) return;

  sessionStorage.removeItem(ACCESS_TOKEN_KEY);
  sessionStorage.removeItem(REFRESH_TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);

  notifyAuthChanged();
}

const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");

const ACCESS_TOKEN_KEY = "cinplex_access_token";
const REFRESH_TOKEN_KEY = "cinplex_refresh_token";
const USER_KEY = "cinplex_user";

let refreshPromise: Promise<string | null> | null = null;

interface RefreshResponse {
  success: boolean;
  accessToken: string;
  refreshToken: string;
  tokenType: "Bearer";
  expiresIn: string;
}

function notifyAuthChanged(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("cinplex-auth-changed"));
  }
}

function clearStoredAuth(): void {
  if (typeof window === "undefined") return;

  sessionStorage.removeItem(ACCESS_TOKEN_KEY);
  sessionStorage.removeItem(REFRESH_TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);

  notifyAuthChanged();
}

async function refreshToken(): Promise<string | null> {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    if (!API_URL || typeof window === "undefined") {
      return null;
    }

    const storedRefreshToken = sessionStorage.getItem(REFRESH_TOKEN_KEY);

    if (!storedRefreshToken) {
      return null;
    }

    try {
      const response = await fetch(`${API_URL}/auth/refresh`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          refreshToken: storedRefreshToken,
        }),
        cache: "no-store",
      });

      if (!response.ok) {
        // Invalid or expired refresh token.
        if (response.status === 401 || response.status === 403) {
          clearStoredAuth();
          return null;
        }

        // A server error should not automatically log the user out.
        throw new Error(
          `Unable to refresh session: ${response.status}`,
        );
      }

      const data = (await response.json()) as RefreshResponse;

      if (!data.success || !data.accessToken || !data.refreshToken) {
        clearStoredAuth();
        return null;
      }

      // Prevent a pending refresh from restoring an old session
      // after logout or another account has logged in.
      const currentRefreshToken =
        sessionStorage.getItem(REFRESH_TOKEN_KEY);

      if (currentRefreshToken !== storedRefreshToken) {
        return sessionStorage.getItem(ACCESS_TOKEN_KEY);
      }

      // Save rotated tokens.
      sessionStorage.setItem(ACCESS_TOKEN_KEY, data.accessToken);
      sessionStorage.setItem(REFRESH_TOKEN_KEY, data.refreshToken);

      return data.accessToken;
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }

      throw new Error(
        "Unable to refresh your session. Check your connection and try again.",
      );
    }
  })();

  try {
    return await refreshPromise;
  } finally {
    refreshPromise = null;
  }
}

function isAuthEndpoint(endpoint: string): boolean {
  return [
    "/auth/login",
    "/auth/register",
    "/auth/refresh",
    "/auth/forgot-password",
    "/auth/reset-password",
    "/auth/verify-email",
    "/auth/resend-verification",
  ].some((path) => endpoint.startsWith(path));
}

export async function apiFetch<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  if (!API_URL) {
    throw new Error(
      "Configure NEXT_PUBLIC_API_URL in .env.local",
    );
  }

  const normalizedEndpoint = endpoint.startsWith("/")
    ? endpoint
    : `/${endpoint}`;

  const makeRequest = async (
    token?: string | null,
  ): Promise<Response> => {
    const headers = new Headers(options.headers);

    const isFormData =
      typeof FormData !== "undefined" &&
      options.body instanceof FormData;

    // Set JSON content type only when sending a non-FormData body.
    // The browser must set the multipart boundary for FormData.
    if (
      options.body !== undefined &&
      !isFormData &&
      !headers.has("Content-Type")
    ) {
      headers.set("Content-Type", "application/json");
    }

    const accessToken =
      token ??
      (typeof window !== "undefined"
        ? sessionStorage.getItem(ACCESS_TOKEN_KEY)
        : null);

    if (
      accessToken &&
      !isAuthEndpoint(normalizedEndpoint)
    ) {
      headers.set("Authorization", `Bearer ${accessToken}`);
    }

    return fetch(`${API_URL}${normalizedEndpoint}`, {
      ...options,
      headers,
      cache: "no-store",
    });
  };

  let response = await makeRequest();

  // Retry once after refreshing an expired access token.
  if (
    response.status === 401 &&
    !isAuthEndpoint(normalizedEndpoint) &&
    typeof window !== "undefined" &&
    sessionStorage.getItem(REFRESH_TOKEN_KEY)
  ) {
    const newAccessToken = await refreshToken();

    if (!newAccessToken) {
      clearStoredAuth();

      throw new Error(
        "Your session has expired. Please log in again.",
      );
    }

    response = await makeRequest(newAccessToken);
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const message = Array.isArray(data?.message)
      ? data.message.join(", ")
      : data?.message;

    throw new Error(
      message || `API request failed: ${response.status}`,
    );
  }

  return data as T;
}

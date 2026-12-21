import { useAuthStore } from "@/store/auth-store";
import { refreshToken as refreshTokenApi } from "@/services/auth.service";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "http://localhost:8080/api/v1";

const AI_BASE_URL = (
  process.env.NEXT_PUBLIC_MEDNEXA_API_URL ||
  "http://localhost:8081"
).replace(/\/+$/, "");

let refreshPromise = null;

function buildHeaders(extra) {
  const headers = { ...(extra || {}) };
  const token = useAuthStore.getState().accessToken;

  if (token) headers.Authorization = `Bearer ${token}`;

  return headers;
}

async function performRefresh() {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const result = await refreshTokenApi();
      const newToken = result?.data?.accessToken;

      if (!newToken) return null;

      useAuthStore.setState({
        accessToken: newToken,
        isAuthenticated: true,
        isLoading: false,
      });

      return newToken;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

function forceLogout() {
  useAuthStore.setState({
    accessToken: null,
    user: null,
    isAuthenticated: false,
    isLoading: false,
    initialized: true,
  });

  if (typeof window !== "undefined") {
    const path = window.location.pathname;

    if (!path.startsWith("/login") && !path.startsWith("/register")) {
      window.location.href = "/login";
    }
  }
}

export async function apiFetch(path, options = {}) {
  const url = path.startsWith("http")
    ? path
    : `${API_BASE_URL}${path}`;

  const isAiEndpoint = url.startsWith(`${AI_BASE_URL}/api/ai/`);

  const isAuthEndpoint =
    /\/auth\/(refresh|login|register)/.test(path);

  const fetchConfig = {
    ...options,
    headers: buildHeaders(options.headers),

    // MedNexa uses JWT only.
    // MedCore requires cookies for authentication.
    credentials: isAiEndpoint ? "omit" : "include",

    cache: "no-store",
  };

  let response = await fetch(url, fetchConfig);

  const shouldRefresh =
    response.status === 401 ||
    (!isAiEndpoint && response.status === 403);

  if (shouldRefresh && !isAuthEndpoint) {
    const newToken = await performRefresh();

    if (newToken) {
      response = await fetch(url, {
        ...fetchConfig,
        headers: buildHeaders(options.headers),
      });
    } else {
      forceLogout();
    }
  }

  return response;
}
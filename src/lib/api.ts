/**
 * API client — thin fetch wrapper that:
 * - Prepends the connected school's base URL
 * - Attaches the bearer auth token
 * - Handles JSON parsing + error normalisation
 * - Supports multipart uploads (avatar, payment proof)
 */

import { secureStorage, appStorage } from "./storage";
import { API_TIMEOUT_MS } from "@/constants";
import type { ApiError } from "@/types/api";

export class ApiClientError extends Error {
  status: number;
  body: ApiError | null;

  constructor(message: string, status: number, body: ApiError | null = null) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.body = body;
  }
}

async function getBaseUrl(): Promise<string> {
  const url = await appStorage.getSchoolBaseUrl();
  if (!url) throw new ApiClientError("No school connected. Please connect to a school first.", 0);
  return url.replace(/\/+$/, ""); // trim trailing slash
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  const token = await secureStorage.getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
}

async function doFetch<T>(
  path: string,
  options: RequestInit = {},
  timeoutMs = API_TIMEOUT_MS,
): Promise<T> {
  const baseUrl = await getBaseUrl();
  const authHeaders = await getAuthHeaders();

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers: {
        ...authHeaders,
        ...options.headers,
      },
      signal: controller.signal,
    });

    const text = await res.text();
    const body = text ? JSON.parse(text) : null;

    if (!res.ok) {
      const message =
        body?.message || body?.error || `Request failed (${res.status})`;
      throw new ApiClientError(message, res.status, body);
    }

    return body as T;
  } catch (err: any) {
    if (err instanceof ApiClientError) throw err;
    if (err.name === "AbortError") {
      throw new ApiClientError("Request timed out. Check your internet connection.", 0);
    }
    throw new ApiClientError(
      err.message || "Network error. Please check your connection and try again.",
      0,
    );
  } finally {
    clearTimeout(timeoutId);
  }
}

export const api = {
  get<T>(path: string): Promise<T> {
    return doFetch<T>(path, { method: "GET" });
  },

  post<T>(path: string, body?: any): Promise<T> {
    return doFetch<T>(path, {
      method: "POST",
      body: body ? JSON.stringify(body) : undefined,
    });
  },

  patch<T>(path: string, body?: any): Promise<T> {
    return doFetch<T>(path, {
      method: "PATCH",
      body: body ? JSON.stringify(body) : undefined,
    });
  },

  delete<T>(path: string): Promise<T> {
    return doFetch<T>(path, { method: "DELETE" });
  },

  /**
   * Multipart upload (e.g. avatar, payment proof).
   * Does NOT set Content-Type — fetch sets the multipart boundary automatically.
   */
  upload<T>(path: string, formData: FormData): Promise<T> {
    return doFetch<T>(path, {
      method: "POST",
      body: formData,
      headers: {}, // let fetch set Content-Type for multipart
    });
  },
};

/**
 * Fetch school info from the connected school's public endpoint.
 * Does not require auth.
 */
export async function fetchSchoolInfo(baseUrl: string): Promise<any> {
  const cleanUrl = baseUrl.replace(/\/+$/, "");
  const res = await fetch(`${cleanUrl}/api/public/school-info`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });
  const text = await res.text();
  const body = text ? JSON.parse(text) : null;
  if (!res.ok) {
    throw new ApiClientError(
      body?.message || body?.error || "Failed to fetch school info.",
      res.status,
      body,
    );
  }
  return body;
}

/**
 * Resolve a school code via the central registry.
 */
export async function resolveSchoolCode(code: string): Promise<any> {
  const { REGISTRY_BASE_URL } = await import("@/constants");
  const res = await fetch(
    `${REGISTRY_BASE_URL}/resolve?code=${encodeURIComponent(code.toUpperCase())}`,
    {
      method: "GET",
      headers: { "Content-Type": "application/json" },
    },
  );
  const text = await res.text();
  const body = text ? JSON.parse(text) : null;
  if (!res.ok) {
    throw new ApiClientError(
      body?.message || body?.error || "School code not found.",
      res.status,
      body,
    );
  }
  return body;
}

import { handleStaticDemoRequest } from './staticDemoApi';

const GUEST_TOKEN_KEY = 'spicora_guest_token';
// Keep access token in memory only; persistent session uses HttpOnly cookie set by API.
let inMemoryAccessToken: string | null = null;
const IS_STATIC_DEMO = import.meta.env.VITE_STATIC_DEMO === 'true';

export function getGuestToken(): string {
  let token = localStorage.getItem(GUEST_TOKEN_KEY);
  if (!token) {
    token = `gst_${crypto.randomUUID()}`;
    localStorage.setItem(GUEST_TOKEN_KEY, token);
  }
  return token;
}

export function getAccessToken(): string | null {
  return inMemoryAccessToken;
}

export function setAccessToken(token: string | null) {
  inMemoryAccessToken = token;
}

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public details?: unknown) {
    super(message);
  }
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<{ data: T; meta?: any }> {
  if (IS_STATIC_DEMO) {
    return handleStaticDemoRequest<T>(path, options);
  }

  const headers = new Headers(options.headers);
  headers.set('x-guest-token', getGuestToken());
  const token = getAccessToken();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`/api${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.success === false) {
    throw new ApiError(
      res.status,
      json.error?.code || 'REQUEST_FAILED',
      json.error?.message || `Request failed (${res.status})`,
      json.error?.details
    );
  }

  return { data: json.data as T, meta: json.meta };
}

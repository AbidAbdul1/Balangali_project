/**
 * Per-User Session & Client Storage Isolation Helper
 *
 * Ensures every logged-in account (and each guest browser session) gets
 * isolated API headers (Bearer token + X-Guest-Id) and namespaced client storage keys.
 */

const AUTH_TOKEN_KEY = 'travelmate_auth_token';
const GUEST_ID_KEY = 'travelmate_guest_id';
const ACTIVE_USER_ID_KEY = 'travelmate_active_user_id';

export function getOrCreateGuestId(): string {
  if (typeof window === 'undefined') return 'ssr-guest';
  try {
    let guestId = localStorage.getItem(GUEST_ID_KEY);
    if (!guestId || !/^[a-zA-Z0-9_-]{8,64}$/.test(guestId)) {
      const rand =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
          : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
      guestId = `g_${rand}`;
      localStorage.setItem(GUEST_ID_KEY, guestId);
    }
    return guestId;
  } catch {
    return 'guest_fallback';
  }
}

export function setActiveUserId(userId: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (userId) {
      localStorage.setItem(ACTIVE_USER_ID_KEY, userId);
    } else {
      localStorage.removeItem(ACTIVE_USER_ID_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function getActiveUserId(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(ACTIVE_USER_ID_KEY) || null;
  } catch {
    return null;
  }
}

export function getActiveUserScope(explicitUserId?: string | null): string {
  const uid = explicitUserId !== undefined ? explicitUserId : getActiveUserId();
  if (uid) return `user:${uid}`;
  return `guest:${getOrCreateGuestId()}`;
}

export function scopedStorageKey(baseKey: string, explicitUserId?: string | null): string {
  return `${baseKey}__${getActiveUserScope(explicitUserId)}`;
}

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY) || null;
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (token) localStorage.setItem(AUTH_TOKEN_KEY, token);
    else localStorage.removeItem(AUTH_TOKEN_KEY);
  } catch {
    // ignore
  }
}

export function getAuthFetchHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const headers: Record<string, string> = {
    'X-Guest-Id': getOrCreateGuestId(),
    ...extra,
  };
  const token = getAuthToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

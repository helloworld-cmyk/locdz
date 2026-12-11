import { create } from "zustand";

import type { AuthUser } from "@/types/auth";
import {
  STORAGE_KEYS,
  getItem,
  getJSON,
  removeItem,
  setItem,
  setJSON,
} from "@/utils/storage";

export type SessionUser = AuthUser;

/** Cặp token trả về từ /auth/login hoặc /auth/refresh. */
export type SessionTokens = {
  accessToken: string;
  refreshToken?: string;
  expiresIn?: number | null;
};

type SessionState = {
  user: AuthUser | null;
  hydrated: boolean;
  /** Đọc phiên đăng nhập + token từ storage — gọi trong useEffect ở consumer. */
  hydrate: () => void;
  /** Lưu token và hồ sơ người dùng sau khi đăng nhập thành công. */
  login: (user: AuthUser, tokens: SessionTokens) => void;
  /** Cập nhật hồ sơ người dùng (ví dụ sau khi gọi /me) mà không đụng token. */
  setUser: (user: AuthUser) => void;
  /** Xóa phiên đăng nhập và token. */
  clearSession: () => void;
};

export const useSessionStore = create<SessionState>()((set) => ({
  user: null,
  hydrated: false,

  hydrate: () => {
    const user = getJSON<AuthUser>(STORAGE_KEYS.user);
    const valid =
      user !== null && typeof user === "object" && typeof user.name === "string"
        ? user
        : null;

    set({ user: valid, hydrated: true });
  },

  login: (user, tokens) => {
    setItem(STORAGE_KEYS.accessToken, tokens.accessToken);
    if (tokens.refreshToken) {
      setItem(STORAGE_KEYS.refreshToken, tokens.refreshToken);
    } else {
      /*
       * Backend không trả refresh token mới ⇒ xoá token cũ để phiên cũ không
       * "hồi sinh" nhầm (bug: token refresh cũ còn sót lại).
       */
      removeItem(STORAGE_KEYS.refreshToken);
    }
    setStoredTokenExpiry(tokens.expiresIn);
    setJSON(STORAGE_KEYS.user, user);
    set({ user });
  },

  setUser: (user) => {
    setJSON(STORAGE_KEYS.user, user);
    set({ user });
  },

  clearSession: () => {
    removeItem(STORAGE_KEYS.user);
    removeItem(STORAGE_KEYS.accessToken);
    removeItem(STORAGE_KEYS.refreshToken);
    removeItem(STORAGE_KEYS.accessTokenExpiresAt);
    set({ user: null });
  },
}));

/**
 * Ghi mốc hết hạn của access token từ `expiresIn` (giây). Thiếu/không hợp lệ
 * thì xoá mốc (coi như không xác định).
 */
export function setStoredTokenExpiry(expiresIn?: number | null): void {
  if (
    typeof expiresIn === "number" &&
    Number.isFinite(expiresIn) &&
    expiresIn > 0
  ) {
    setItem(
      STORAGE_KEYS.accessTokenExpiresAt,
      String(Date.now() + expiresIn * 1000)
    );
    return;
  }

  removeItem(STORAGE_KEYS.accessTokenExpiresAt);
}

/** Mốc hết hạn (epoch ms) của access token, null nếu không xác định. */
export function getStoredTokenExpiresAt(): number | null {
  const raw = getItem(STORAGE_KEYS.accessTokenExpiresAt);
  if (raw === null) return null;

  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

/** Access token đã hết hạn theo mốc đã lưu hay chưa. */
export function isAccessTokenExpired(): boolean {
  const expiresAt = getStoredTokenExpiresAt();
  if (expiresAt === null) return false;

  return Date.now() >= expiresAt;
}

/**
 * Có phiên dùng được hay không (đọc đồng bộ từ storage).
 * - Không có access token → false.
 * - Access token còn hạn → true.
 * - Access token hết hạn nhưng còn refresh token (interceptor tự làm mới) → true.
 * - Access token hết hạn và không còn refresh token → false (phiên đã chết).
 */
export function hasStoredToken(): boolean {
  const token = getItem(STORAGE_KEYS.accessToken);
  if (token === null || token.length === 0) return false;

  if (!isAccessTokenExpired()) return true;

  const refreshToken = getItem(STORAGE_KEYS.refreshToken);
  return refreshToken !== null && refreshToken.length > 0;
}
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
    }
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
    set({ user: null });
  },
}));

/** Có token access đang lưu hay không (đọc đồng bộ từ storage). */
export function hasStoredToken(): boolean {
  const token = getItem(STORAGE_KEYS.accessToken);
  return token !== null && token.length > 0;
}
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  hasStoredToken,
  useSessionStore,
} from "../session-store";
import { STORAGE_KEYS, getItem, setItem, setJSON } from "@/utils/storage";

function resetStore() {
  useSessionStore.setState({ user: null, hydrated: false });
}

describe("session-store (driver)", () => {
  beforeEach(resetStore);

  it("hydrate đọc hồ sơ hợp lệ, bỏ hồ sơ hỏng", () => {
    useSessionStore.getState().hydrate();
    expect(useSessionStore.getState()).toMatchObject({
      user: null,
      hydrated: true,
    });

    setJSON(STORAGE_KEYS.user, { name: "Tài xế" });
    useSessionStore.getState().hydrate();
    expect(useSessionStore.getState().user).toEqual({ name: "Tài xế" });

    setJSON(STORAGE_KEYS.user, { name: 123 });
    useSessionStore.getState().hydrate();
    expect(useSessionStore.getState().user).toBeNull();
  });

  it("login lưu token + hồ sơ", () => {
    useSessionStore.getState().login(
      { name: "Tài xế" },
      { accessToken: "a1", refreshToken: "r1" },
    );

    expect(getItem(STORAGE_KEYS.accessToken)).toBe("a1");
    expect(getItem(STORAGE_KEYS.refreshToken)).toBe("r1");
    expect(useSessionStore.getState().user).toEqual({ name: "Tài xế" });
    expect(hasStoredToken()).toBe(true);
  });

  it("login không có refreshToken thì xoá refresh token cũ (không hồi sinh phiên cũ)", () => {
    setItem(STORAGE_KEYS.refreshToken, "refresh-cu");
    useSessionStore.getState().login(
      { name: "Tài xế" },
      { accessToken: "a1" },
    );
    expect(getItem(STORAGE_KEYS.refreshToken)).toBeNull();
  });

  it("setUser ghi hồ sơ mới xuống storage", () => {
    useSessionStore.getState().setUser({ id: "u1", name: "B" });
    expect(JSON.parse(getItem(STORAGE_KEYS.user) ?? "null")).toEqual({
      id: "u1",
      name: "B",
    });
  });

  it("clearSession xoá user + token", () => {
    useSessionStore.getState().login(
      { name: "Tài xế" },
      { accessToken: "a1", refreshToken: "r1" },
    );
    useSessionStore.getState().clearSession();

    expect(useSessionStore.getState().user).toBeNull();
    for (const key of Object.values(STORAGE_KEYS)) {
      expect(getItem(key)).toBeNull();
    }
    expect(hasStoredToken()).toBe(false);
  });
});

describe("session-store — theo dõi hạn access token (expiresIn)", () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetStore();
  });

  it("login lưu mốc hết hạn; hasStoredToken vẫn true khi còn hạn", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-15T00:00:00Z"));
    useSessionStore.getState().login(
      { name: "Tài xế" },
      { accessToken: "a1", refreshToken: "r1", expiresIn: 3600 },
    );

    vi.setSystemTime(new Date("2026-01-15T00:30:00Z"));
    expect(hasStoredToken()).toBe(true);
    vi.useRealTimers();
  });

  it("access token hết hạn & không còn refresh token → phiên chết", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-15T00:00:00Z"));
    useSessionStore.getState().login(
      { name: "Tài xế" },
      { accessToken: "a1", expiresIn: 60 },
    );

    vi.setSystemTime(new Date("2026-01-15T00:02:00Z"));
    expect(hasStoredToken()).toBe(false);
    vi.useRealTimers();
  });

  it("access token hết hạn nhưng còn refresh token → vẫn khôi phục được", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-15T00:00:00Z"));
    useSessionStore.getState().login(
      { name: "Tài xế" },
      { accessToken: "a1", refreshToken: "r1", expiresIn: 60 },
    );

    vi.setSystemTime(new Date("2026-01-15T00:02:00Z"));
    expect(hasStoredToken()).toBe(true);
    vi.useRealTimers();
  });

  it("không có expiresIn → không lưu mốc hết hạn", () => {
    useSessionStore.getState().login({ name: "Tài xế" }, { accessToken: "a1" });

    expect(getItem(STORAGE_KEYS.accessTokenExpiresAt)).toBeNull();
    expect(hasStoredToken()).toBe(true);
  });

  it("clearSession xoá cả mốc hết hạn", () => {
    useSessionStore.getState().login(
      { name: "Tài xế" },
      { accessToken: "a1", expiresIn: 3600 },
    );
    useSessionStore.getState().clearSession();

    expect(getItem(STORAGE_KEYS.accessTokenExpiresAt)).toBeNull();
  });
});
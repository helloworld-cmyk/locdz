import { beforeEach, describe, expect, it } from "vitest";

import {
  clearAll,
  getItem,
  getJSON,
  isStorageAvailable,
  removeItem,
  setItem,
  setJSON,
  STORAGE_KEYS,
} from "../storage";

describe("storage helper (driver)", () => {
  beforeEach(() => window.localStorage.clear());

  it("đọc/ghi/xoá chuỗi", () => {
    setItem(STORAGE_KEYS.accessToken, "abc");
    expect(getItem(STORAGE_KEYS.accessToken)).toBe("abc");
    removeItem(STORAGE_KEYS.accessToken);
    expect(getItem(STORAGE_KEYS.accessToken)).toBeNull();
  });

  it("getJSON trả null khi rỗng hoặc JSON hỏng", () => {
    expect(getJSON(STORAGE_KEYS.user)).toBeNull();
    setItem(STORAGE_KEYS.user, "not-json");
    expect(getJSON(STORAGE_KEYS.user)).toBeNull();
    setJSON(STORAGE_KEYS.user, { name: "A" });
    expect(getJSON(STORAGE_KEYS.user)).toEqual({ name: "A" });
  });

  it("clearAll xoá toàn bộ storage", () => {
    setItem("x", "1");
    clearAll();
    expect(getItem("x")).toBeNull();
  });

  it("isStorageAvailable true trong jsdom", () => {
    expect(isStorageAvailable()).toBe(true);
  });
});
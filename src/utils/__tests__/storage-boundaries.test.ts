import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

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

describe("storage — biên giá trị JSON", () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it("getJSON đọc được mảng/số/boolean/null", () => {
    setJSON("arr", [1, 2, 3]);
    expect(getJSON<number[]>("arr")).toEqual([1, 2, 3]);
    setJSON("num", 0);
    expect(getJSON<number>("num")).toBe(0);
    setJSON("bool", false);
    expect(getJSON<boolean>("bool")).toBe(false);
    setJSON("nil", null);
    expect(getJSON("nil")).toBeNull();
  });

  it("getJSON trả null cho chuỗi không phải JSON ('undefined', '{')", () => {
    setItem("a", "undefined");
    expect(getJSON("a")).toBeNull();
    setItem("b", "{");
    expect(getJSON("b")).toBeNull();
  });

  it("setJSON nuốt lỗi với giá trị vòng (circular)", () => {
    const circular: Record<string, unknown> = {};
    circular.self = circular;
    expect(() => setJSON("c", circular)).not.toThrow();
    expect(getItem("c")).toBeNull();
  });

  it("setItem nuốt lỗi khi storage ném (quota/private mode)", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceeded");
    });
    expect(() => setItem(STORAGE_KEYS.accessToken, "x")).not.toThrow();
  });

  it("getItem trả null khi storage ném", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    expect(getItem(STORAGE_KEYS.accessToken)).toBeNull();
  });

  it("removeItem/clearAll nuốt lỗi khi storage ném", () => {
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new Error("x");
    });
    vi.spyOn(Storage.prototype, "clear").mockImplementation(() => {
      throw new Error("y");
    });
    expect(() => removeItem(STORAGE_KEYS.user)).not.toThrow();
    expect(() => clearAll()).not.toThrow();
  });

  it("isStorageAvailable = false khi localStorage ném (private mode)", () => {
    const descriptor = Object.getOwnPropertyDescriptor(window, "localStorage");
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      get() {
        throw new Error("denied");
      },
    });
    try {
      expect(isStorageAvailable()).toBe(false);
    } finally {
      if (descriptor) Object.defineProperty(window, "localStorage", descriptor);
    }
  });
});

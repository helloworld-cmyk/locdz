import { describe, expect, it } from "vitest";

import { APP_CODE, ApiError, wrapRequest } from "../types";

describe("APP_CODE — mã envelope backend", () => {
  it("SUCCESS = 0 và các mã là số nguyên dương phân biệt", () => {
    expect(APP_CODE.SUCCESS).toBe(0);
    const others = [
      APP_CODE.UNKNOWN_ERROR,
      APP_CODE.USER_DEACTIVATE,
      APP_CODE.USER_EXITS,
      APP_CODE.INPUT_INVALID,
      APP_CODE.INVALID_PASSWORD,
      APP_CODE.INVALID_TOKEN,
    ];
    for (const code of others) {
      expect(Number.isInteger(code)).toBe(true);
      expect(code).toBeGreaterThan(0);
    }
    expect(new Set(others).size).toBe(others.length);
  });
});

describe("wrapRequest — bọc body", () => {
  it("bọc payload vào { wsRequest } đúng tham chiếu", () => {
    const payload = { identifier: "a@x.com", password: "x" };
    const wrapped = wrapRequest(payload);
    expect(wrapped).toEqual({ wsRequest: payload });
    expect(wrapped.wsRequest).toBe(payload);
  });

  it("giữ nguyên payload falsy (0, '', false, null) trong wsRequest", () => {
    expect(wrapRequest(0)).toEqual({ wsRequest: 0 });
    expect(wrapRequest("")).toEqual({ wsRequest: "" });
    expect(wrapRequest(false)).toEqual({ wsRequest: false });
    expect(wrapRequest(null)).toEqual({ wsRequest: null });
  });
});

describe("ApiError", () => {
  it("mang name/code/message và là Error", () => {
    const error = new ApiError(5, "Sai mật khẩu", 400);
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe("ApiError");
    expect(error.code).toBe(5);
    expect(error.message).toBe("Sai mật khẩu");
    expect(error.status).toBe(400);
  });

  it("status không truyền thì undefined", () => {
    expect(new ApiError(1, "lỗi").status).toBeUndefined();
  });
});

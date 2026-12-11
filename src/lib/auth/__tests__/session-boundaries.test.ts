import { beforeEach, describe, expect, it } from "vitest";
import { http, HttpResponse } from "msw";

import { API_BASE_URL } from "@/api/client/base";
import { getQueryClient } from "@/api/query-client";
import { useSessionStore } from "@/global-states/session-store";
import { STORAGE_KEYS, getItem, setItem } from "@/utils/storage";
import { loginRequest, logoutRequest } from "../session";
import { makeMe } from "@/test/fixtures/me";
import { envelope, makeTokens } from "@/test/fixtures/backend-trip";
import { server } from "@/test/msw/server";

const base = API_BASE_URL;

function loginOk() {
  server.use(
    http.post(`${base}/auth/login`, () => HttpResponse.json(envelope(makeTokens()))),
  );
}

function meFails() {
  server.use(
    http.get(`${base}/me`, () => HttpResponse.json({ message: "boom" }, { status: 500 })),
  );
}

describe("loginRequest — tên hiển thị tạm từ identifier (qua /me lỗi mạng)", () => {
  beforeEach(() => {
    useSessionStore.setState({ user: null, hydrated: false });
    getQueryClient().clear();
  });

  it("email → lấy phần local, chuẩn hoá dấu phân cách", async () => {
    loginOk();
    meFails();
    const user = await loginRequest({ identifier: "a.b_c-d@x.com", password: "x" });
    expect(user.name).toBe("A B C D");
  });

  it("identifier chỉ có khoảng trắng → 'Tài xế'", async () => {
    loginOk();
    meFails();
    const user = await loginRequest({ identifier: "   ", password: "x" });
    expect(user.name).toBe("Tài xế");
  });

  it("SĐT (không có @) giữ nguyên chữ số", async () => {
    loginOk();
    meFails();
    const user = await loginRequest({ identifier: "0912345678", password: "x" });
    expect(user.name).toBe("0912345678");
  });
});

describe("loginRequest — token & lỗi", () => {
  beforeEach(() => {
    useSessionStore.setState({ user: null, hydrated: false });
    getQueryClient().clear();
  });

  it("wsResponse null (không có token) → AuthApiError 502", async () => {
    server.use(
      http.post(`${base}/auth/login`, () => HttpResponse.json(envelope(null))),
    );
    await expect(
      loginRequest({ identifier: "a@x.com", password: "x" }),
    ).rejects.toMatchObject({ name: "AuthApiError", status: 502 });
  });

  it("loginAPI lỗi mạng → AuthApiError thông báo kết nối, status 0", async () => {
    server.use(http.post(`${base}/auth/login`, () => HttpResponse.error()));
    await expect(
      loginRequest({ identifier: "a@x.com", password: "x" }),
    ).rejects.toMatchObject({
      name: "AuthApiError",
      status: 0,
      message: "Không kết nối được máy chủ. Vui lòng kiểm tra mạng và thử lại.",
    });
  });

  it("thiếu refreshToken trong response → không ghi refresh, phiên vẫn dựng được", async () => {
    server.use(
      http.post(`${base}/auth/login`, () =>
        HttpResponse.json(envelope(makeTokens({ refreshToken: undefined as unknown as string }))),
      ),
      http.get(`${base}/me`, () => HttpResponse.json(envelope(makeMe()))),
    );

    await loginRequest({ identifier: "tai@x.com", password: "x" });
    expect(getItem(STORAGE_KEYS.accessToken)).toBe("access-1");
    expect(getItem(STORAGE_KEYS.refreshToken)).toBeNull();
  });

  it("không xoá refresh token cũ khi response thiếu refresh (hành vi hiện tại)", async () => {
    setItem(STORAGE_KEYS.refreshToken, "refresh-cu");
    server.use(
      http.post(`${base}/auth/login`, () =>
        HttpResponse.json(
          envelope(makeTokens({ refreshToken: undefined as unknown as string })),
        ),
      ),
    );
    meFails();
    await loginRequest({ identifier: "a@x.com", password: "x" });
    // Store login chỉ ghi refresh khi có giá trị ⇒ token cũ còn nằm lại.
    expect(getItem(STORAGE_KEYS.refreshToken)).toBe("refresh-cu");
  });
});

describe("logoutRequest — biên", () => {
  beforeEach(() => {
    useSessionStore.setState({ user: null, hydrated: false });
    getQueryClient().clear();
  });

  it("logoutAPI ném lỗi mạng vẫn xoá phiên + cache /me", async () => {
    useSessionStore.setState({ user: { name: "Tài xế" } });
    getQueryClient().setQueryData(["me"], makeMe());
    server.use(http.post(`${base}/auth/logout`, () => HttpResponse.error()));

    await expect(logoutRequest()).resolves.toBeUndefined();
    expect(useSessionStore.getState().user).toBeNull();
    expect(getQueryClient().getQueryData(["me"])).toBeUndefined();
  });
});

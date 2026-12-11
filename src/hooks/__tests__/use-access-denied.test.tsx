import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { http, HttpResponse } from "msw";

import { API_BASE_URL } from "@/api/client/base";
import { useSessionStore } from "@/global-states/session-store";
import { LOGIN_PATH } from "@/lib/auth/paths";
import { STORAGE_KEYS, setItem } from "@/utils/storage";
import { envelope } from "@/test/fixtures/backend-trip";
import { refresh, replace } from "@/test/mocks/next-navigation";
import { server } from "@/test/msw/server";
import { useAccessDenied } from "../use-access-denied";

const base = API_BASE_URL;

describe("useAccessDenied", () => {
  beforeEach(() => {
    replace.mockReset();
    refresh.mockReset();
    useSessionStore.setState({ user: { name: "Tài xế" }, hydrated: true });
    setItem(STORAGE_KEYS.accessToken, "a1");
    server.use(
      http.post(`${base}/auth/logout`, () => HttpResponse.json(envelope(null))),
    );
  });

  it("đăng xuất khỏi màn chặn quyền: xoá phiên, về đăng nhập, bật loading", async () => {
    const { result } = renderHook(() => useAccessDenied());
    expect(result.current.loading).toBe(false);

    await act(async () => {
      await result.current.handleLogout();
    });

    expect(useSessionStore.getState().user).toBeNull();
    expect(replace).toHaveBeenCalledWith(LOGIN_PATH);
    expect(refresh).toHaveBeenCalled();
    expect(result.current.loading).toBe(true);
  });

  it("có guard: gọi lại sau khi đang loading không phát sinh request thứ hai", async () => {
    let calls = 0;
    server.use(
      http.post(`${base}/auth/logout`, () => {
        calls += 1;
        return HttpResponse.json(envelope(null));
      }),
    );

    const { result } = renderHook(() => useAccessDenied());

    await act(async () => {
      await result.current.handleLogout();
    });
    await act(async () => {
      await result.current.handleLogout();
    });

    expect(calls).toBe(1);
  });
});

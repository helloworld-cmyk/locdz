import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { http, HttpResponse } from "msw";

import { API_BASE_URL } from "@/api/client/base";
import { useSessionStore } from "@/global-states/session-store";
import { STORAGE_KEYS, setItem } from "@/utils/storage";
import { envelope } from "@/test/fixtures/backend-trip";
import { refresh, replace } from "@/test/mocks/next-navigation";
import { server } from "@/test/msw/server";
import { useLogoutButton } from "../use-logout-button";

const base = API_BASE_URL;

describe("useLogoutButton", () => {
  beforeEach(() => {
    replace.mockReset();
    refresh.mockReset();
    useSessionStore.setState({ user: { name: "Tài xế" }, hydrated: true });
    setItem(STORAGE_KEYS.accessToken, "a1");
    server.use(
      http.post(`${base}/auth/logout`, () => HttpResponse.json(envelope(null))),
    );
  });

  it("đăng xuất: xoá phiên, điều hướng về /dang-nhap", async () => {
    const { result } = renderHook(() => useLogoutButton());

    await act(async () => {
      await result.current.handleLogout();
    });

    expect(useSessionStore.getState().user).toBeNull();
    expect(replace).toHaveBeenCalledWith("/dang-nhap");
    expect(refresh).toHaveBeenCalled();
  });

  it("logoutAPI lỗi mạng vẫn điều hướng và xoá phiên", async () => {
    server.use(http.post(`${base}/auth/logout`, () => HttpResponse.error()));
    const { result } = renderHook(() => useLogoutButton());

    await act(async () => {
      await result.current.handleLogout();
    });

    expect(useSessionStore.getState().user).toBeNull();
    expect(replace).toHaveBeenCalledWith("/dang-nhap");
  });

  it("gọi khi chưa có phiên vẫn điều hướng, không ném", async () => {
    useSessionStore.setState({ user: null });
    const { result } = renderHook(() => useLogoutButton());

    await act(async () => {
      await result.current.handleLogout();
    });

    expect(replace).toHaveBeenCalledWith("/dang-nhap");
  });
});

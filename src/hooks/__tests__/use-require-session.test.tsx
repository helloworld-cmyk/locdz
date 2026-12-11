import { waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { http, HttpResponse } from "msw";

import { API_BASE_URL } from "@/api/client/base";
import { useSessionStore } from "@/global-states/session-store";
import { LOGIN_PATH } from "@/lib/auth/paths";
import { STORAGE_KEYS, setItem, setJSON } from "@/utils/storage";
import { envelope } from "@/test/fixtures/backend-trip";
import { makeMe } from "@/test/fixtures/me";
import { replace, refresh } from "@/test/mocks/next-navigation";
import { server } from "@/test/msw/server";
import { renderHookWithQuery } from "@/test/fixtures/query-wrapper";
import { useRequireSession } from "../use-require-session";

const base = API_BASE_URL;

describe("useRequireSession", () => {
  beforeEach(() => {
    replace.mockReset();
    refresh.mockReset();
    useSessionStore.setState({ user: null, hydrated: false });
  });

  it("không có phiên → điều hướng về trang đăng nhập", async () => {
    const { result } = renderHookWithQuery(() => useRequireSession());

    await waitFor(() => expect(result.current.hydrated).toBe(true));
    await waitFor(() => expect(replace).toHaveBeenCalledWith(LOGIN_PATH));
    expect(result.current.user).toBeNull();
  });

  it("có phiên + token hợp lệ → không điều hướng, access ready", async () => {
    setJSON(STORAGE_KEYS.user, { id: "u1", name: "Tài xế" });
    setItem(STORAGE_KEYS.accessToken, "a1");
    server.use(http.get(`${base}/me`, () => HttpResponse.json(envelope(makeMe()))));

    const { result } = renderHookWithQuery(() => useRequireSession());

    await waitFor(() => expect(result.current.access.status).toBe("ready"));
    expect(replace).not.toHaveBeenCalled();
  });

  it("có hồ sơ nhưng thiếu token → xoá phiên và về đăng nhập", async () => {
    setJSON(STORAGE_KEYS.user, { id: "u1", name: "Tài xế" });

    const { result } = renderHookWithQuery(() => useRequireSession());

    await waitFor(() => expect(replace).toHaveBeenCalledWith(LOGIN_PATH));
    await waitFor(() => expect(useSessionStore.getState().user).toBeNull());
    expect(result.current.user).toBeNull();
  });
});

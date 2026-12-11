import { act, renderHook, waitFor } from "@testing-library/react";
import type { FormEvent } from "react";
import { beforeEach, describe, expect, it } from "vitest";
import { http, HttpResponse } from "msw";

import { API_BASE_URL } from "@/api/client/base";
import { useSessionStore } from "@/global-states/session-store";
import { envelope, makeTokens } from "@/test/fixtures/backend-trip";
import { makeMe } from "@/test/fixtures/me";
import { refresh, replace } from "@/test/mocks/next-navigation";
import { server } from "@/test/msw/server";

import { useLogin } from "../use-login";

const base = API_BASE_URL;

function submitEvent() {
  return { preventDefault() {} } as FormEvent<HTMLFormElement>;
}

describe("useLogin — chặn double-submit ở tầng hook", () => {
  beforeEach(() => {
    replace.mockReset();
    refresh.mockReset();
    useSessionStore.setState({ user: null, hydrated: true });
  });

  it("gọi handleSubmit hai lần liên tiếp chỉ đăng nhập một lần", async () => {
    let calls = 0;
    server.use(
      http.post(`${base}/auth/login`, async () => {
        calls += 1;
        await new Promise((resolve) => setTimeout(resolve, 30));
        return HttpResponse.json(envelope(makeTokens()));
      }),
      http.get(`${base}/me`, () => HttpResponse.json(envelope(makeMe()))),
    );

    const { result } = renderHook(() => useLogin());

    act(() => {
      result.current.setIdentifier("0912345678");
      result.current.setPassword("secret");
    });

    await act(async () => {
      await Promise.all([
        result.current.handleSubmit(submitEvent()),
        result.current.handleSubmit(submitEvent()),
      ]);
    });

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/"));
    expect(calls).toBe(1);
  });

  it("form rỗng: không gửi request đăng nhập, báo lỗi", async () => {
    let calls = 0;
    server.use(
      http.post(`${base}/auth/login`, () => {
        calls += 1;
        return HttpResponse.json(envelope(makeTokens()));
      }),
    );

    const { result } = renderHook(() => useLogin());

    await act(async () => {
      await result.current.handleSubmit(submitEvent());
    });

    expect(calls).toBe(0);
    expect(result.current.status?.kind).toBe("error");
    expect(result.current.loading).toBe(false);
  });
});

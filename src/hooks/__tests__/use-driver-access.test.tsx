import { waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { http, HttpResponse } from "msw";

import { API_BASE_URL } from "@/api/client/base";
import { envelope } from "@/test/fixtures/backend-trip";
import { makeMe } from "@/test/fixtures/me";
import { server } from "@/test/msw/server";
import { renderHookWithQuery } from "@/test/fixtures/query-wrapper";
import { useDriverAccess } from "../use-driver-access";

const base = API_BASE_URL;

describe("useDriverAccess", () => {
  it("enabled=false → loading, không gọi /me", () => {
    const { result } = renderHookWithQuery(() => useDriverAccess(false));
    expect(result.current.status).toBe("loading");
    expect(result.current.me).toBeNull();
    expect(result.current.denial).toBeNull();
  });

  it("tài khoản DRIVER ACTIVE → ready kèm hồ sơ", async () => {
    server.use(http.get(`${base}/me`, () => HttpResponse.json(envelope(makeMe()))));
    const { result } = renderHookWithQuery(() => useDriverAccess(true));

    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(result.current.me?.id).toBe("user-1");
    expect(result.current.denial).toBeNull();
  });

  it("không phải DRIVER → denied lý do no-driver", async () => {
    server.use(
      http.get(`${base}/me`, () =>
        HttpResponse.json(envelope(makeMe({ authorities: ["CUSTOMER:c1"] }))),
      ),
    );
    const { result } = renderHookWithQuery(() => useDriverAccess(true));

    await waitFor(() => expect(result.current.status).toBe("denied"));
    expect(result.current.denial?.reason).toBe("no-driver");
  });

  it("tài khoản chưa kích hoạt → denied lý do account-inactive", async () => {
    server.use(
      http.get(`${base}/me`, () =>
        HttpResponse.json(envelope(makeMe({ accountStatus: "PENDING" }))),
      ),
    );
    const { result } = renderHookWithQuery(() => useDriverAccess(true));

    await waitFor(() => expect(result.current.status).toBe("denied"));
    expect(result.current.denial?.reason).toBe("account-inactive");
  });

  it("/me lỗi backend → error để UI cho thử lại", async () => {
    server.use(
      http.get(`${base}/me`, () => HttpResponse.json({ message: "boom" }, { status: 500 })),
    );
    const { result } = renderHookWithQuery(() => useDriverAccess(true));

    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(result.current.me).toBeNull();
  });

  it("mảng authorities rỗng → denied no-driver", async () => {
    server.use(
      http.get(`${base}/me`, () =>
        HttpResponse.json(envelope(makeMe({ authorities: [] }))),
      ),
    );
    const { result } = renderHookWithQuery(() => useDriverAccess(true));

    await waitFor(() => expect(result.current.status).toBe("denied"));
    expect(result.current.denial?.reason).toBe("no-driver");
  });
});

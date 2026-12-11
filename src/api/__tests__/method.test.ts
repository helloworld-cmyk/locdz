import { describe, expect, it } from "vitest";
import { http, HttpResponse } from "msw";

import { API_BASE_URL } from "@/api/client/base";
import { authApi, noAuthApi } from "@/api/method";
import { APP_CODE } from "@/api/types";
import { envelope } from "@/test/fixtures/backend-trip";
import { server } from "@/test/msw/server";

const base = API_BASE_URL;

function capture(method: "get" | "post" | "put" | "patch" | "delete") {
  const seen: { url?: string; body?: unknown } = {};
  server.use(
    http[method](`${base}/echo`, async ({ request }) => {
      seen.url = new URL(request.url).pathname;
      const text = await request.text();
      seen.body = text ? JSON.parse(text) : undefined;
      return HttpResponse.json(envelope({ ok: true }));
    }),
  );
  return seen;
}

describe("authApi / noAuthApi — bóc dữ liệu & gửi body", () => {
  it("get trả thẳng wsResponse đã unwrap", async () => {
    server.use(
      http.get(`${base}/echo`, () =>
        HttpResponse.json(envelope([{ tripId: "t1" }])),
      ),
    );
    await expect(authApi.get("/echo")).resolves.toEqual([{ tripId: "t1" }]);
  });

  it("post gửi body nguyên vẹn và trả wsResponse", async () => {
    const seen = capture("post");
    const result = await noAuthApi.post("/echo", { wsRequest: { a: 1 } });
    expect(result).toEqual({ ok: true });
    expect(seen.body).toEqual({ wsRequest: { a: 1 } });
  });

  it("put/patch/delete dùng đúng HTTP method", async () => {
    for (const method of ["put", "patch", "delete"] as const) {
      let methodSeen = "";
      server.use(
        http[method](`${base}/echo`, ({ request }) => {
          methodSeen = request.method;
          return HttpResponse.json(envelope("done"));
        }),
      );
      const result =
        method === "put"
          ? await authApi.put("/echo", { wsRequest: {} })
          : method === "patch"
            ? await authApi.patch("/echo", { wsRequest: {} })
            : await authApi.delete("/echo");
      expect(result).toBe("done");
      expect(methodSeen).toBe(method.toUpperCase());
    }
  });

  it("envelope lỗi bị reject thành ApiError với code đúng", async () => {
    server.use(
      http.post(`${base}/echo`, () =>
        HttpResponse.json(
          envelope(null, APP_CODE.INPUT_INVALID, "Dữ liệu không hợp lệ"),
        ),
      ),
    );
    await expect(authApi.post("/echo", { wsRequest: {} })).rejects.toMatchObject({
      name: "ApiError",
      code: APP_CODE.INPUT_INVALID,
      message: "Dữ liệu không hợp lệ",
    });
  });

  it("payload tuỳ chọn: post không body vẫn gọi được", async () => {
    let body: string | undefined;
    server.use(
      http.post(`${base}/echo`, async ({ request }) => {
        body = await request.text();
        return HttpResponse.json(envelope(1));
      }),
    );
    await expect(authApi.post("/echo")).resolves.toBe(1);
    expect(body ?? "").toBe("");
  });

  it("lỗi HTTP không envelope (500) vẫn là lỗi, không phải ApiError unwrap", async () => {
    server.use(
      http.get(`${base}/echo`, () =>
        HttpResponse.json({ message: "boom" }, { status: 500 }),
      ),
    );
    await expect(authApi.get("/echo")).rejects.toBeInstanceOf(Error);
  });
});

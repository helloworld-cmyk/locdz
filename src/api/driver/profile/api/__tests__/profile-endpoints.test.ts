import { describe, expect, it } from "vitest";
import { http, HttpResponse } from "msw";

import { API_BASE_URL } from "@/api/client/base";
import { envelope } from "@/test/fixtures/backend-trip";
import { server } from "@/test/msw/server";
import { getProfileAPI, mapBackendDriverProfile } from "../get-profile";
import { updateProfileAPI } from "../update-profile";

const base = API_BASE_URL;

function rawProfile(overrides: Record<string, unknown> = {}) {
  return {
    driverId: "user-1",
    driverProfileId: "profile-1",
    companyId: "company-1",
    companyName: "Nhà xe Phương Nam",
    fullName: "Nguyễn Văn Tài",
    phone: "0912345678",
    email: "tai@x.com",
    employeeCode: "TX-01",
    licenseNumber: "012345678901",
    licenseClass: "D1",
    licenseExpiresOn: "2027-06-30",
    status: "ACTIVE",
    ...overrides,
  };
}

describe("mapBackendDriverProfile", () => {
  it("map đầy đủ field", () => {
    const mapped = mapBackendDriverProfile(rawProfile());
    expect(mapped.id).toBe("profile-1");
    expect(mapped.userId).toBe("user-1");
    expect(mapped.licenseClass).toBe("D1");
    expect(mapped.status).toBe("ACTIVE");
  });

  it("id ưu tiên driverProfileId, thiếu (nullish) thì lấy driverId", () => {
    expect(
      mapBackendDriverProfile(
        rawProfile({ driverProfileId: undefined as unknown as string }),
      ).id,
    ).toBe("user-1");
    // Chuỗi rỗng KHÔNG phải nullish nên vẫn được giữ.
    expect(
      mapBackendDriverProfile(rawProfile({ driverProfileId: "" })).id,
    ).toBe("");
  });

  it("giá trị null → chuỗi rỗng an toàn", () => {
    const mapped = mapBackendDriverProfile(
      rawProfile({
        companyName: null,
        phone: null,
        email: null,
        employeeCode: null,
        licenseNumber: null,
        licenseClass: null,
        licenseExpiresOn: null,
      }),
    );
    for (const value of [
      mapped.companyName,
      mapped.phone,
      mapped.email,
      mapped.employeeCode,
      mapped.licenseNumber,
      mapped.licenseClass,
      mapped.licenseExpiresOn,
    ]) {
      expect(value).toBe("");
    }
  });
});

describe("getProfileAPI", () => {
  it("GET /me/driver-profile và trả hồ sơ đã map", async () => {
    let path = "";
    server.use(
      http.get(`${base}/me/driver-profile`, ({ request }) => {
        path = request.url;
        return HttpResponse.json(envelope(rawProfile()));
      }),
    );
    const profile = await getProfileAPI();
    expect(new URL(path).pathname).toBe("/me/driver-profile");
    expect(profile.fullName).toBe("Nguyễn Văn Tài");
  });

  it("wsResponse null → DriverApiError 'không tìm thấy hồ sơ' status 400", async () => {
    server.use(
      http.get(`${base}/me/driver-profile`, () => HttpResponse.json(envelope(null))),
    );
    await expect(getProfileAPI()).rejects.toMatchObject({
      name: "DriverApiError",
      status: 400,
      message: "Không tìm thấy hồ sơ tài xế.",
    });
  });

  it("wsResponse là kiểu nguyên thuỷ → DriverApiError", async () => {
    server.use(
      http.get(`${base}/me/driver-profile`, () =>
        HttpResponse.json(envelope("not-an-object")),
      ),
    );
    await expect(getProfileAPI()).rejects.toMatchObject({ name: "DriverApiError" });
  });
});

describe("updateProfileAPI", () => {
  it("PATCH body bọc wsRequest và map lại kết quả", async () => {
    let method = "";
    let path = "";
    let body: unknown;
    server.use(
      http.patch(`${base}/me/driver-profile`, async ({ request }) => {
        method = request.method;
        path = request.url;
        body = await request.json();
        return HttpResponse.json(envelope(rawProfile({ licenseClass: "D2" })));
      }),
    );

    const res = await updateProfileAPI({ licenseClass: "D2" });
    expect(method).toBe("PATCH");
    expect(new URL(path).pathname).toBe("/me/driver-profile");
    expect(body).toEqual({ wsRequest: { licenseClass: "D2" } });
    expect(res.licenseClass).toBe("D2");
  });

  it("body rỗng {} vẫn hợp lệ", async () => {
    let body: unknown;
    server.use(
      http.patch(`${base}/me/driver-profile`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(envelope(rawProfile()));
      }),
    );
    await updateProfileAPI({});
    expect(body).toEqual({ wsRequest: {} });
  });

  it("wsResponse null → DriverApiError 'không cập nhật được' status 400", async () => {
    server.use(
      http.patch(`${base}/me/driver-profile`, () => HttpResponse.json(envelope(null))),
    );
    await expect(updateProfileAPI({})).rejects.toMatchObject({
      name: "DriverApiError",
      status: 400,
      message: "Không cập nhật được hồ sơ.",
    });
  });

  it("envelope lỗi → giữ message, status từ HTTP", async () => {
    server.use(
      http.patch(`${base}/me/driver-profile`, () =>
        HttpResponse.json(
          { code: 4, message: "Dữ liệu sai", wsResponse: null },
          { status: 400 },
        ),
      ),
    );
    await expect(updateProfileAPI({})).rejects.toMatchObject({
      name: "DriverApiError",
      status: 400,
      message: "Dữ liệu sai",
    });
  });
});

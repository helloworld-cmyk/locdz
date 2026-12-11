import { describe, expect, it } from "vitest";

import { ApiError } from "@/api/types";
import { DriverApiError, runDriverRequest } from "../errors";

describe("runDriverRequest — biên và luồng lỗi", () => {
  it("trả giá trị falsy nguyên vẹn khi thành công", async () => {
    await expect(runDriverRequest(async () => 0)).resolves.toBe(0);
    await expect(runDriverRequest(async () => "")).resolves.toBe("");
    await expect(runDriverRequest(async () => null)).resolves.toBeNull();
    await expect(runDriverRequest(async () => undefined)).resolves.toBeUndefined();
  });

  it("ApiError thiếu status → DriverApiError status 0 nhưng giữ message", async () => {
    await expect(
      runDriverRequest(async () => {
        throw new ApiError(4, "Thiếu status");
      }),
    ).rejects.toMatchObject({
      name: "DriverApiError",
      message: "Thiếu status",
      status: 0,
    });
  });

  it("ApiError có status → giữ nguyên status và message", async () => {
    await expect(
      runDriverRequest(async () => {
        throw new ApiError(6, "Hết token", 401);
      }),
    ).rejects.toMatchObject({ name: "DriverApiError", status: 401, message: "Hết token" });
  });

  it("giữ nguyên tham chiếu DriverApiError khi đã là DriverApiError", async () => {
    const error = new DriverApiError("Đã chuẩn hoá", 422);
    await expect(
      runDriverRequest(async () => {
        throw error;
      }),
    ).rejects.toBe(error);
  });

  it("lỗi không phải Error (string/null/undefined) → thông báo kết nối, status 0", async () => {
    for (const thrown of ["boom", null, undefined, 42]) {
      await expect(
        runDriverRequest(async () => {
          throw thrown;
        }),
      ).rejects.toMatchObject({
        name: "DriverApiError",
        status: 0,
        message: "Không kết nối được máy chủ. Vui lòng thử lại.",
      });
    }
  });

  it("DriverApiError giữ name và status qua constructor", () => {
    const error = new DriverApiError("x", 503);
    expect(error.name).toBe("DriverApiError");
    expect(error.status).toBe(503);
    expect(error).toBeInstanceOf(Error);
  });
});

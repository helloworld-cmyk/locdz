import { describe, expect, it } from "vitest";

import { ApiError } from "@/api/types";
import { DriverApiError, runDriverRequest } from "../errors";

describe("runDriverRequest — chuẩn hoá lỗi API tài xế", () => {
  it("trả nguyên kết quả khi thành công", async () => {
    await expect(runDriverRequest(async () => 42)).resolves.toBe(42);
  });

  it("giữ nguyên DriverApiError", async () => {
    const error = new DriverApiError("Có lỗi", 400);
    await expect(
      runDriverRequest(async () => {
        throw error;
      }),
    ).rejects.toBe(error);
  });

  it("chuyển ApiError sang DriverApiError kèm status", async () => {
    await expect(
      runDriverRequest(async () => {
        throw new ApiError(5, "Sai mật khẩu", 400);
      }),
    ).rejects.toMatchObject({
      name: "DriverApiError",
      message: "Sai mật khẩu",
      status: 400,
    });
  });

  it("lỗi không xác định trả thông báo kết nối, status 0", async () => {
    await expect(
      runDriverRequest(async () => {
        throw new Error("network");
      }),
    ).rejects.toMatchObject({
      name: "DriverApiError",
      message: "Không kết nối được máy chủ. Vui lòng thử lại.",
      status: 0,
    });
  });
});
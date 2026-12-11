import { authApi } from "../../method";

/* Trạng thái tài khoản. */
export type AccountStatus = "ACTIVE" | "PENDING" | "SUSPENDED" | "CLOSED";

/* Phản hồi /me: thông tin tài khoản hiện tại lấy từ access token. */
export type MeResponse = {
  id: string;
  fullName: string;
  /** Có thể null: tài khoản đăng ký chỉ bằng SĐT. */
  phone: string | null;
  /** Có thể null: tài khoản đăng ký chỉ bằng SĐT. */
  email: string | null;
  accountStatus: AccountStatus;
  createdAt?: string;
  /** Danh sách authority dạng "ROLE:<companyId>", ví dụ "DRIVER:<uuid>". */
  authorities: string[];
};

/* Tiền tố authority BE cấp cho tài xế của một hãng: "DRIVER:<companyId>". */
export const DRIVER_AUTHORITY_PREFIX = "DRIVER:";

/* Lý do chặn truy cập ứng dụng tài xế. */
export type DriverAccessDenial = {
  reason: "account-inactive" | "no-driver";
  message: string;
};

/* Tài khoản có authority tài xế của ít nhất một hãng hay không. */
export function isDriver(me: MeResponse): boolean {
  return me.authorities.some((authority) =>
    authority.startsWith(DRIVER_AUTHORITY_PREFIX)
  );
}

/*
 * Kiểm tra quyền vào ứng dụng tài xế: tài khoản phải ACTIVE và là DRIVER của ít
 * nhất một hãng. Trả null nếu hợp lệ, ngược lại trả lý do để UI báo lỗi.
 */
export function getDriverAccessDenial(
  me: MeResponse
): DriverAccessDenial | null {
  if (me.accountStatus !== "ACTIVE") {
    return {
      reason: "account-inactive",
      message:
        "Tài khoản của bạn chưa được kích hoạt nên không thể truy cập ứng dụng tài xế.",
    };
  }

  if (!isDriver(me)) {
    return {
      reason: "no-driver",
      message:
        "Tài khoản này không phải tài xế (DRIVER) của hãng xe nào. Vui lòng đăng nhập bằng tài khoản tài xế.",
    };
  }

  return null;
}

/* Gọi API lấy thông tin tài khoản đang đăng nhập. */
export function getMeAPI(): Promise<MeResponse> {
  return authApi.get<MeResponse>("/me");
}
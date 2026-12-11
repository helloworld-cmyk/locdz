"use client";

import {
  getDriverAccessDenial,
  type DriverAccessDenial,
  type MeResponse,
} from "@/api/auth/api/get-me";
import { useMe } from "@/api/auth/tanstack/use-me";

/* Trạng thái quyền truy cập ứng dụng tài xế của phiên hiện tại. */
export type DriverAccessStatus = "loading" | "ready" | "denied" | "error";

export type DriverAccess = {
  status: DriverAccessStatus;
  /** Hồ sơ /me đã dùng để kiểm tra quyền; null khi chưa tải xong hoặc lỗi. */
  me: MeResponse | null;
  /** Lý do bị chặn khi status = "denied". */
  denial: DriverAccessDenial | null;
  /** Gọi lại /me khi status = "error". */
  retry: () => void;
};

/**
 * Kiểm tra tài khoản đang đăng nhập có quyền vào ứng dụng tài xế hay không:
 * - ACTIVE và có authority DRIVER của ít nhất một hãng -> "ready".
 * - Thiếu quyền / tài khoản chưa kích hoạt -> "denied" kèm message hiển thị.
 * - /me lỗi (network, backend) -> "error" để UI cho thử lại.
 */
export function useDriverAccess(enabled: boolean): DriverAccess {
  const { data: me, isError, refetch } = useMe({ enabled, retry: false });

  const denial = me ? getDriverAccessDenial(me) : null;

  const status: DriverAccessStatus = isError
    ? "error"
    : !me
      ? "loading"
      : denial
        ? "denied"
        : "ready";

  return { status, me: me ?? null, denial, retry: refetch };
}
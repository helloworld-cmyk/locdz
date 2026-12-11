import { getDriverAccessDenial, getMeAPI } from "@/api/auth/api/get-me";
import { loginAPI } from "@/api/auth/api/login";
import { logoutAPI } from "@/api/auth/api/logout";
import { getQueryClient } from "@/api/query-client";
import { ApiError } from "@/api/types";
import {
  useSessionStore,
  type SessionUser,
} from "@/global-states/session-store";
import type { LoginInput } from "@/types/auth";

export class AuthApiError extends Error {
  readonly status: number;
  readonly code?: number;

  constructor(message: string, status: number, code?: number) {
    super(message);
    this.name = "AuthApiError";
    this.status = status;
    this.code = code;
  }
}

function toAuthApiError(error: unknown): AuthApiError {
  if (error instanceof ApiError) {
    return new AuthApiError(error.message, error.status ?? 0, error.code);
  }

  return new AuthApiError(
    "Không kết nối được máy chủ. Vui lòng kiểm tra mạng và thử lại.",
    0
  );
}

/** Tên hiển thị tạm thời từ email/SĐT trước khi /me trả về họ tên thật. */
function displayNameFromIdentifier(identifier: string): string {
  const localPart = identifier.includes("@")
    ? identifier.slice(0, identifier.indexOf("@"))
    : identifier;

  return (
    localPart
      .replace(/[._-]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .replace(/(^|\s)\S/g, (char) => char.toUpperCase()) || "Tài xế"
  );
}

/**
 * Đăng nhập tài xế: lấy token, lưu phiên tạm rồi kiểm tra quyền qua /me.
 * - Không phải DRIVER / tài khoản bị khóa -> hủy phiên và báo lỗi ngay tại form.
 * - /me lỗi mạng -> giữ phiên tạm, để RequireSession kiểm tra lại.
 */
export async function loginRequest(input: LoginInput): Promise<SessionUser> {
  try {
    const tokens = await loginAPI({
      identifier: input.identifier,
      password: input.password,
    });

    if (!tokens?.accessToken) {
      throw new AuthApiError(
        "Phiên đăng nhập không hợp lệ. Vui lòng thử lại.",
        502
      );
    }

    const store = useSessionStore.getState();
    store.login(
      { name: displayNameFromIdentifier(input.identifier) },
      {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        expiresIn: tokens.expiresIn,
      }
    );

    try {
      const me = await getQueryClient().fetchQuery({
        queryKey: ["me"],
        queryFn: getMeAPI,
        staleTime: 30_000,
        retry: false,
      });

      const denial = getDriverAccessDenial(me);
      if (denial) {
        store.clearSession();
        // Xoá cache /me để lần đăng nhập sau không dùng lại hồ sơ không hợp lệ.
        getQueryClient().clear();
        throw new AuthApiError(denial.message, 403);
      }

      store.setUser({
        id: me.id,
        name: me.fullName,
        email: me.email,
        phone: me.phone,
      });
    } catch (accessError) {
      if (accessError instanceof AuthApiError) throw accessError;
      /* /me lỗi (network/backend): giữ phiên tạm, RequireSession sẽ kiểm lại. */
    }

    const user = useSessionStore.getState().user;
    if (!user) {
      throw new AuthApiError(
        "Phiên đăng nhập không hợp lệ. Vui lòng thử lại.",
        502
      );
    }

    return user;
  } catch (error) {
    if (error instanceof AuthApiError) throw error;
    throw toAuthApiError(error);
  }
}

/** Đăng xuất: thu hồi token ở backend, xóa cache /me và phiên local. */
export async function logoutRequest(): Promise<void> {
  await logoutAPI().catch(() => undefined);

  getQueryClient().removeQueries({ queryKey: ["me"] });
  useSessionStore.getState().clearSession();
}
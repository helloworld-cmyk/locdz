import type { LoginStatusKind } from "../_hooks/use-login";

/* Màu chữ cho thông báo trạng thái đăng nhập theo loại trạng thái. */
export function statusColor(kind: LoginStatusKind): string {
  if (kind === "error") return "text-red-600";
  if (kind === "success") return "text-green-600";
  return "text-sky-600";
}

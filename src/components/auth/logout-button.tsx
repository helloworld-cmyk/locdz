"use client";

import { Icon } from "@/components/ui/icon";
import { useLogoutButton } from "@/hooks/use-logout-button";

export function LogoutButton() {
  const { loading, handleLogout } = useLogoutButton();

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      className="flex min-h-12 w-full max-w-[320px] items-center justify-center gap-2 rounded-[14px] border border-red-200 bg-red-50 text-[14.5px] font-semibold text-red-600 transition-colors hover:border-red-300 hover:bg-red-100 hover:text-red-700 disabled:opacity-70"
    >
      <Icon name="logout" className="h-[18px] w-[18px]" />
      {loading ? "Đang đăng xuất..." : "Đăng xuất khỏi thiết bị này"}
    </button>
  );
}
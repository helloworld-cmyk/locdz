"use client";

import type { ReactNode } from "react";

import { AccessDenied } from "@/components/auth/access-denied";
import { useRequireSession } from "@/hooks/use-require-session";

function LoadingScreen() {
  return (
    <div className="grid min-h-dvh place-items-center bg-canvas">
      <p className="text-sm font-semibold text-slate-500">
        Đang tải phiên đăng nhập...
      </p>
    </div>
  );
}

export function RequireSession({ children }: { children: ReactNode }) {
  const { hydrated, user, access } = useRequireSession();

  if (!hydrated) return <LoadingScreen />;

  if (!user) return null;

  if (access.status === "loading") return <LoadingScreen />;

  if (access.status === "denied" && access.denial) {
    return (
      <AccessDenied
        title="Không có quyền truy cập"
        description={access.denial.message}
      />
    );
  }

  if (access.status === "error") {
    return (
      <AccessDenied
        title="Không kiểm tra được quyền truy cập"
        description="Không tải được thông tin phiên đăng nhập. Vui lòng kiểm tra kết nối và thử lại."
        onRetry={() => void access.retry()}
      />
    );
  }

  return <>{children}</>;
}
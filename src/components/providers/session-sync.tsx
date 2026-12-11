"use client";

import { useEffect } from "react";

import { useSessionStore } from "@/global-states/session-store";

/* Đọc lại phiên đăng nhập đã lưu (token + hồ sơ) khi ứng dụng khởi động. */
export function SessionSync() {
  const hydrate = useSessionStore((state) => state.hydrate);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  return null;
}
"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import {
  hasStoredToken,
  useSessionStore,
} from "@/global-states/session-store";
import { useDriverAccess } from "@/hooks/use-driver-access";
import { LOGIN_PATH } from "@/lib/auth/paths";

export function useRequireSession() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const hydrated = useSessionStore((state) => state.hydrated);
  const user = useSessionStore((state) => state.user);
  const hydrate = useSessionStore((state) => state.hydrate);
  const clearSession = useSessionStore((state) => state.clearSession);
  const setUser = useSessionStore((state) => state.setUser);

  const hasToken = Boolean(user) && hasStoredToken();
  const access = useDriverAccess(hydrated && hasToken);
  const me = access.me;

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (!hydrated) return;

    if (!user) {
      // Xoá cache phiên cũ để lần đăng nhập sau không dùng lại hồ sơ người trước.
      queryClient.clear();
      router.replace(LOGIN_PATH);
      return;
    }

    if (!hasStoredToken()) {
      clearSession();
      queryClient.clear();
      router.replace(LOGIN_PATH);
    }
  }, [hydrated, user, clearSession, queryClient, router]);

  useEffect(() => {
    // Bỏ qua khi đã đăng xuất: `me` còn cache sẽ ghi đè lại phiên vừa xóa.
    if (!me || !user || !hasStoredToken()) return;
    if (me.id !== user.id || me.fullName !== user.name) {
      setUser({
        id: me.id,
        name: me.fullName,
        email: me.email,
        phone: me.phone,
      });
    }
  }, [me, user, setUser]);

  return { hydrated, user, access };
}
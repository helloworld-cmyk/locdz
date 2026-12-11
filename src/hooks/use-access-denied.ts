"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { LOGIN_PATH } from "@/lib/auth/paths";
import { logoutRequest } from "@/lib/auth/session";

export function useAccessDenied() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    if (loading) return;
    setLoading(true);
    await logoutRequest().catch(() => undefined);
    router.replace(LOGIN_PATH);
    router.refresh();
  }

  return { loading, handleLogout };
}
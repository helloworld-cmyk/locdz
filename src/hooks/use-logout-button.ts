"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { logoutRequest } from "@/lib/auth/session";

export function useLogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);

    await logoutRequest().catch(() => undefined);

    router.replace("/dang-nhap");
    router.refresh();
  }

  return { loading, handleLogout };
}
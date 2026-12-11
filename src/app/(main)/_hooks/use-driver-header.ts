"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { useSessionStore } from "@/global-states/session-store";
import { logoutRequest } from "@/lib/auth/session";

const navItems = [
  { label: "Tổng quan", href: "/" },
  { label: "Hồ sơ", href: "/ho-so" },
] as const;

export type NavItem = { label: string; href: string; active: boolean };

export function useDriverHeader() {
  const router = useRouter();
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const user = useSessionStore((state) => state.user);
  const headerRef = useRef<HTMLElement>(null);

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    setMenuOpen(false);
    await logoutRequest().catch(() => undefined);
    router.replace("/dang-nhap");
    router.refresh();
  }

  const nav: NavItem[] = navItems.map((item) => ({
    ...item,
    active: item.href === pathname,
  }));
  const showUser = pathname !== "/dang-nhap";
  const displayName = (showUser ? user?.name : null) || "Tài xế";
  const initial = displayName.trim().charAt(0).toUpperCase() || "T";
  const roleLabel = "Tài xế";

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 8);

    update();
    window.addEventListener("scroll", update, { passive: true });

    return () => window.removeEventListener("scroll", update);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    const onOutsideClick = (event: MouseEvent) => {
      if (
        headerRef.current &&
        !headerRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false);
      }
    };
    const onResize = () => {
      if (window.innerWidth > 900) setMenuOpen(false);
    };

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("click", onOutsideClick);
    window.addEventListener("resize", onResize);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("click", onOutsideClick);
      window.removeEventListener("resize", onResize);
    };
  }, [menuOpen]);

  return {
    scrolled,
    menuOpen,
    setMenuOpen,
    loggingOut,
    handleLogout,
    headerRef,
    nav,
    displayName,
    initial,
    roleLabel,
  };
}
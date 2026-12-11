"use client";

import { createPortal } from "react-dom";

import { useMounted } from "@/hooks/use-mounted";

interface PortalProps {
  children: React.ReactNode;
}

export default function Portal({ children }: PortalProps) {
  const mounted = useMounted();

  if (!mounted) return null;

  return createPortal(children, document.body);
}
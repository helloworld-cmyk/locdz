"use client";

import { useEffect, useState, type FormEvent } from "react";

interface UseRejectTripModalProps {
  submitting: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => Promise<boolean>;
}

export function useRejectTripModal({
  submitting,
  onClose,
  onConfirm,
}: UseRejectTripModalProps) {
  const [reason, setReason] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !submitting) onClose();
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose, submitting]);

  const handleReasonChange = (value: string) => {
    setReason(value);
    if (validationError) setValidationError(null);
  };

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedReason = reason.trim();

    if (trimmedReason.length < 3) {
      setValidationError("Vui lòng nhập lý do từ chối (ít nhất 3 ký tự).");
      return;
    }

    setValidationError(null);

    const success = await onConfirm(trimmedReason);

    if (success) onClose();
  }

  return { reason, validationError, handleReasonChange, handleSubmit };
}
"use client";

import { useState } from "react";

interface UseIncidentModalProps {
  onSubmit: (type: string, description: string) => void;
}

export function useIncidentModal({ onSubmit }: UseIncidentModalProps) {
  const [type, setType] = useState("");
  const [description, setDescription] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!type || description.trim().length < 3) return;
    onSubmit(type, description.trim());
    setType("");
    setDescription("");
  };

  return { type, description, setType, setDescription, handleSubmit };
}
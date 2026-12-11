"use client";

import { useCallback, useEffect, useState } from "react";

import type { DriverProfile } from "@/types";
import type { UpdateDriverProfileRequest } from "@/types/driver";

import { DriverApiError } from "@/api/driver/errors";
import {
  getProfileAPI,
  updateProfileAPI,
} from "@/api/driver/profile/api";

import { normalizeProfile } from "../_utils/profile";

export function useProfile() {
  const [profile, setProfile] = useState<DriverProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setProfile(normalizeProfile(await getProfileAPI()));
    } catch (err: unknown) {
      setError(
        err instanceof DriverApiError
          ? err.message
          : "Không tải được hồ sơ."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    getProfileAPI()
      .then((data) => {
        if (!cancelled) {
          setProfile(normalizeProfile(data));
          setError(null);
        }
      })
      .catch((loadError: unknown) => {
        if (!cancelled) {
          setError(
            loadError instanceof DriverApiError
              ? loadError.message
              : "Không tải được hồ sơ."
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleUpdate = useCallback(
    async (data: UpdateDriverProfileRequest) => {
      try {
        const result = await updateProfileAPI(data);
        setProfile(normalizeProfile(result));
        return true;
      } catch (err: unknown) {
        setError(
          err instanceof DriverApiError
            ? err.message
            : "Cập nhật thất bại."
        );
        return false;
      }
    },
    []
  );

  return { profile, loading, error, reload, update: handleUpdate };
}
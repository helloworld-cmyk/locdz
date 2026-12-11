"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import {
  acceptTripAPI,
  getTripAPI,
  reportIncidentAPI,
  updateAssignmentStatusAPI,
  updateTripStatusAPI,
} from "@/api/driver/trips/api";
import { normalizeTripDetail } from "@/lib/driver/trips";
import type { TripDetail } from "@/types";

function messageOf(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

export function useChuyenPage(tripId: string) {
  const [tripData, setTripData] = useState<TripDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [incidentOpen, setIncidentOpen] = useState(false);
  const [mutating, setMutating] = useState<Set<string>>(new Set());
  const router = useRouter();

  const isMutating = useCallback(
    (action: string) => mutating.has(action),
    [mutating]
  );

  const loadTrip = useCallback(async () => {
    if (!tripId) {
      setError("Thiếu mã chuyến.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await getTripAPI(tripId);
      setTripData(normalizeTripDetail(data));
    } catch (err: unknown) {
      setError(messageOf(err, "Không tải được chi tiết chuyến."));
    } finally {
      setLoading(false);
    }
  }, [tripId]);

  useEffect(() => {
    if (!tripId) return;

    let cancelled = false;

    getTripAPI(tripId)
      .then((data) => {
        if (!cancelled) {
          setTripData(normalizeTripDetail(data));
          setError(null);
        }
      })
      .catch((loadError: unknown) => {
        if (!cancelled) {
          setError(messageOf(loadError, "Không tải được chi tiết chuyến."));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [tripId]);

  const startMutating = useCallback((action: string) => {
    setMutating((prev) => new Set([...prev, action]));
  }, []);

  const stopMutating = useCallback((action: string) => {
    setMutating((prev) => {
      const next = new Set(prev);
      next.delete(action);
      return next;
    });
  }, []);

  const handleAccept = async () => {
    if (!tripId) return;
    startMutating("accept");
    try {
      await acceptTripAPI(tripId);
      await loadTrip();
    } catch (err: unknown) {
      alert(messageOf(err, "Không nhận được chuyến."));
    } finally {
      stopMutating("accept");
    }
  };

  const handleAssignmentStatus = async (
    status: "PREPARING" | "ARRIVED"
  ) => {
    if (!tripId) return;
    const action = status === "PREPARING" ? "preparing" : "arrived";
    startMutating(action);
    try {
      await updateAssignmentStatusAPI(tripId, status);
      await loadTrip();
    } catch (err: unknown) {
      alert(
        messageOf(
          err,
          status === "PREPARING"
            ? "Không cập nhật được trạng thái chuẩn bị."
            : "Không xác nhận được đã tới."
        )
      );
    } finally {
      stopMutating(action);
    }
  };

  const handleStartTrip = async () => {
    if (!tripId) return;
    startMutating("start");
    // console.log("try tryt")
    try {
      await updateTripStatusAPI(tripId, "IN_PROGRESS");
      await loadTrip();
      // console.log("done try")
      router.push(`/dieu-hanh?tripId=${tripId}`);
    } catch (err: unknown) {
      alert(messageOf(err, "Không bắt đầu được chuyến."));
    } finally {
      stopMutating("start");
    }
  };

  const handleOpenOperate = () => {
    if (!tripId) return;
    router.push(`/dieu-hanh?tripId=${tripId}`);
  };

  const handleIncidentSubmit = async (
    type: string,
    description: string
  ) => {
    if (!tripId) return;
    startMutating("incident");
    try {
      await reportIncidentAPI(tripId, type, description);
      setIncidentOpen(false);
      await loadTrip();
    } catch (err: unknown) {
      alert(messageOf(err, "Không gửi được báo cáo sự cố."));
    } finally {
      stopMutating("incident");
    }
  };

  return {
    tripData,
    loading,
    error,
    incidentOpen,
    setIncidentOpen,
    isMutating,
    handleAccept,
    handleAssignmentStatus,
    handleStartTrip,
    handleOpenOperate,
    handleIncidentSubmit,
  };
}
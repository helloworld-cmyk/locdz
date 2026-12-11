"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import type { OperateTrip } from "@/types";
import {
  collectPassengerPaymentAPI,
  getTripAPI,
  reportIncidentAPI,
  updatePassengerStatusAPI,
  updateTripStatusAPI,
} from "@/api/driver/trips/api";
import { normalizeOperateTrip } from "@/lib/driver/operate";

function errorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Không kết nối được máy chủ. Vui lòng thử lại.";
}

interface UseOperateTripProps {
  tripId: string;
}

export function useOperateTrip({ tripId }: UseOperateTripProps) {
  const router = useRouter();
  const [trip, setTrip] = useState<OperateTrip | null>(null);
  const [loading, setLoading] = useState(Boolean(tripId));
  const [error, setError] = useState<string | null>(
    tripId ? null : "Thiếu mã chuyến."
  );
  const [mutating, setMutating] = useState<Set<string>>(new Set());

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
      setTrip(normalizeOperateTrip(data));
    } catch (err: unknown) {
      setError(errorMessage(err));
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
          setTrip(normalizeOperateTrip(data));
          setError(null);
        }
      })
      .catch((loadError: unknown) => {
        if (!cancelled) setError(errorMessage(loadError));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [tripId]);

  const runAction = useCallback(
    async (action: string, fn: () => Promise<void>) => {
      setMutating((prev) => new Set([...prev, action]));
      try {
        await fn();
      } finally {
        setMutating((prev) => {
          const next = new Set(prev);
          next.delete(action);
          return next;
        });
      }
    },
    []
  );

  const completeTrip = useCallback(async () => {
    await runAction("complete", async () => {
      await updateTripStatusAPI(tripId, "COMPLETED");
    });
    router.replace("/lich-chay");
  }, [tripId, runAction, router]);

  const pickUpPassenger = useCallback(
    async (ticketId: string) => {
      await runAction(`pickup-${ticketId}`, async () => {
        await updatePassengerStatusAPI(tripId, ticketId, "PICKED_UP");
      });
      await loadTrip();
    },
    [tripId, runAction, loadTrip]
  );

  const dropOffPassenger = useCallback(
    async (ticketId: string) => {
      await runAction(`dropoff-${ticketId}`, async () => {
        await updatePassengerStatusAPI(tripId, ticketId, "DROPPED_OFF");
      });
      await loadTrip();
    },
    [tripId, runAction, loadTrip]
  );

  const collectPayment = useCallback(
    async (ticketId: string, collectedAmount: number) => {
      await runAction(`payment-${ticketId}`, async () => {
        await collectPassengerPaymentAPI(tripId, ticketId, collectedAmount);
      });
      await loadTrip();
    },
    [tripId, runAction, loadTrip]
  );

  const submitIncident = useCallback(
    async (type: string, description: string) => {
      await runAction("incident", async () => {
        await reportIncidentAPI(tripId, type, description);
      });
    },
    [tripId, runAction]
  );

  return {
    trip,
    loading,
    error,
    isMutating,
    completeTrip,
    pickUpPassenger,
    dropOffPassenger,
    collectPayment,
    submitIncident,
  };
}

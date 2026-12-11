"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { useOperateTrip } from "./use-operate-trip";

export function useDieuHanhPage({ tripId }: { tripId: string }) {
  const router = useRouter();
  const {
    trip,
    loading,
    error,
    isMutating,
    completeTrip,
    pickUpPassenger,
    dropOffPassenger,
    collectPayment,
    submitIncident,
  } = useOperateTrip({ tripId });

  const [incidentOpen, setIncidentOpen] = useState(false);

  useEffect(() => {
    if (trip?.tripStatus === "COMPLETED") {
      router.replace("/lich-chay");
    }
  }, [trip?.tripStatus, router]);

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
    incidentOpen,
    setIncidentOpen,
  };
}
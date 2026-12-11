"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { useOperateTrip } from "./use-operate-trip";

export function useDieuHanhPage({ tripId }: { tripId: string }) {
  const router = useRouter();
  const {
    trip,
    loading,
    error,
    isMutating,
    completeTrip: completeTripRequest,
    pickUpPassenger: pickUpPassengerRequest,
    dropOffPassenger: dropOffPassengerRequest,
    collectPayment: collectPaymentRequest,
    submitIncident: submitIncidentRequest,
  } = useOperateTrip({ tripId });

  const [incidentOpen, setIncidentOpen] = useState(false);
  const [confirmEndOpen, setConfirmEndOpen] = useState(false);

  useEffect(() => {
    if (trip?.tripStatus === "COMPLETED") {
      router.replace("/lich-chay");
    }
  }, [trip?.tripStatus, router]);

  /*
   * Thao tác vận hành gọi API; khi lỗi phải báo cho tài xế biết (mạng/backend
   * lỗi) thay vì thất bại im lặng — đồng bộ với màn chi tiết chuyến.
   */
  const notifyError = useCallback((err: unknown, fallback: string) => {
    alert(err instanceof Error && err.message ? err.message : fallback);
  }, []);

  const completeTrip = useCallback(async () => {
    try {
      await completeTripRequest();
    } catch (err: unknown) {
      notifyError(err, "Không kết thúc được chuyến.");
    }
  }, [completeTripRequest, notifyError]);

  /* Mở hộp thoại xác nhận trước khi kết thúc chuyến (không kết thúc ngay). */
  const requestEndTrip = useCallback(() => setConfirmEndOpen(true), []);

  /* Xác nhận trong modal: đóng modal rồi gọi API kết thúc chuyến. */
  const confirmEndTrip = useCallback(async () => {
    setConfirmEndOpen(false);
    await completeTrip();
  }, [completeTrip]);

  const pickUpPassenger = useCallback(
    async (ticketId: string) => {
      try {
        await pickUpPassengerRequest(ticketId);
      } catch (err: unknown) {
        notifyError(err, "Không cập nhật được trạng thái đón khách.");
      }
    },
    [pickUpPassengerRequest, notifyError]
  );

  const dropOffPassenger = useCallback(
    async (ticketId: string) => {
      try {
        await dropOffPassengerRequest(ticketId);
      } catch (err: unknown) {
        notifyError(err, "Không cập nhật được trạng thái trả khách.");
      }
    },
    [dropOffPassengerRequest, notifyError]
  );

  const collectPayment = useCallback(
    async (ticketId: string, collectedAmount: number) => {
      try {
        await collectPaymentRequest(ticketId, collectedAmount);
      } catch (err: unknown) {
        notifyError(err, "Không ghi nhận được thanh toán.");
      }
    },
    [collectPaymentRequest, notifyError]
  );

  /*
   * Bọc submit để chỉ đóng modal khi API báo thành công. Lỗi đã chuẩn hoá ở
   * tầng API (ApiError) nên giữ modal mở cho tài xế thử lại.
   */
  const submitIncident = useCallback(
    async (type: string, description: string) => {
      try {
        await submitIncidentRequest(type, description);
        setIncidentOpen(false);
      } catch {
        /* Giữ nguyên modal để báo lại; không có state lỗi riêng trên màn. */
      }
    },
    [submitIncidentRequest]
  );

  return {
    trip,
    loading,
    error,
    isMutating,
    completeTrip,
    requestEndTrip,
    confirmEndTrip,
    pickUpPassenger,
    dropOffPassenger,
    collectPayment,
    submitIncident,
    incidentOpen,
    setIncidentOpen,
    confirmEndOpen,
    setConfirmEndOpen,
  };
}

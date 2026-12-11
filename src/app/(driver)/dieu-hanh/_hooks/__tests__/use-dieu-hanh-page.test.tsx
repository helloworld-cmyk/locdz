import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";

import { API_BASE_URL } from "@/api/client/base";
import { envelope, makeBackendTrip } from "@/test/fixtures/backend-trip";
import { server } from "@/test/msw/server";

import { useDieuHanhPage } from "../use-dieu-hanh-page";

const base = API_BASE_URL;
const TRIP_ID = "trip-1";

const incidentResponse = {
  id: "incident-1",
  tripId: TRIP_ID,
  type: "PASSENGER_NO_SHOW",
  description: "Khách không có mặt",
  status: "OPEN",
  openedAt: "2026-01-15T08:00:00+07:00",
};

beforeEach(() => {
  /* Chuyến đang điều hành — không kích hoạt redirect "COMPLETED". */
  server.use(
    http.get(`${base}/me/driver-trips/:id`, () =>
      HttpResponse.json(
        envelope(
          makeBackendTrip({
            tripId: TRIP_ID,
            tripStatus: "IN_PROGRESS",
            assignmentStatus: "ARRIVED",
          })
        )
      )
    )
  );
});

describe("useDieuHanhPage — báo sự cố", () => {
  it("báo sự cố thành công (200/OK) → đóng modal", async () => {
    server.use(
      http.post(`${base}/me/driver-trips/:id/incidents`, () =>
        HttpResponse.json(envelope(incidentResponse))
      )
    );

    const { result } = renderHook(() => useDieuHanhPage({ tripId: TRIP_ID }));

    await waitFor(() => expect(result.current.trip).not.toBeNull());

    act(() => result.current.setIncidentOpen(true));
    expect(result.current.incidentOpen).toBe(true);

    await act(async () => {
      await result.current.submitIncident(
        "PASSENGER_NO_SHOW",
        "Khách không có mặt"
      );
    });

    expect(result.current.incidentOpen).toBe(false);
  });

  it("báo sự cố lỗi nghiệp vụ (code ≠ 0) → giữ modal mở để thử lại", async () => {
    server.use(
      http.post(`${base}/me/driver-trips/:id/incidents`, () =>
        HttpResponse.json({ code: 7, message: "Không gửi được báo cáo" })
      )
    );

    const { result } = renderHook(() => useDieuHanhPage({ tripId: TRIP_ID }));

    await waitFor(() => expect(result.current.trip).not.toBeNull());

    act(() => result.current.setIncidentOpen(true));

    await act(async () => {
      await result.current.submitIncident("PASSENGER_NO_SHOW", "Khách không có mặt");
    });

    expect(result.current.incidentOpen).toBe(true);
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useDieuHanhPage — thao tác vận hành báo lỗi", () => {
  it("đón khách lỗi API (code ≠ 0): báo lỗi cho tài xế, không ném ra ngoài", async () => {
    const alertSpy = vi.spyOn(window, "alert").mockImplementation(() => {});
    server.use(
      http.patch(`${base}/me/driver-trips/:id/passengers/:ticketId/status`, () =>
        HttpResponse.json({
          code: 7,
          message: "Không cập nhật được trạng thái đón khách.",
        })
      )
    );

    const { result } = renderHook(() => useDieuHanhPage({ tripId: TRIP_ID }));
    await waitFor(() => expect(result.current.trip).not.toBeNull());

    await act(async () => {
      await expect(
        result.current.pickUpPassenger("ticket-1")
      ).resolves.toBeUndefined();
    });

    expect(alertSpy).toHaveBeenCalledWith(
      "Không cập nhật được trạng thái đón khách."
    );
  });

  it("thu tiền lỗi mạng (không có envelope): báo lỗi kết nối", async () => {
    const alertSpy = vi.spyOn(window, "alert").mockImplementation(() => {});
    server.use(
      http.post(
        `${base}/me/driver-trips/:id/passengers/:ticketId/collect-payment`,
        () => HttpResponse.error()
      )
    );

    const { result } = renderHook(() => useDieuHanhPage({ tripId: TRIP_ID }));
    await waitFor(() => expect(result.current.trip).not.toBeNull());

    await act(async () => {
      await result.current.collectPayment("ticket-1", 250000);
    });

    expect(alertSpy).toHaveBeenCalledWith(
      "Không kết nối được máy chủ. Vui lòng thử lại."
    );
  });
});

describe("useDieuHanhPage — xác nhận kết thúc chuyến", () => {
  it("requestEndTrip mở hộp thoại, KHÔNG gọi API kết thúc ngay", async () => {
    let patchCalls = 0;
    server.use(
      http.patch(`${base}/me/driver-trips/:id/status`, () => {
        patchCalls += 1;
        return HttpResponse.json(
          envelope(makeBackendTrip({ tripStatus: "COMPLETED" }))
        );
      })
    );

    const { result } = renderHook(() => useDieuHanhPage({ tripId: TRIP_ID }));
    await waitFor(() => expect(result.current.trip).not.toBeNull());

    act(() => result.current.requestEndTrip());

    expect(result.current.confirmEndOpen).toBe(true);
    expect(patchCalls).toBe(0);
  });

  it("confirmEndTrip gọi API kết thúc và đóng hộp thoại", async () => {
    let patchCalls = 0;
    server.use(
      http.patch(`${base}/me/driver-trips/:id/status`, () => {
        patchCalls += 1;
        return HttpResponse.json(
          envelope(makeBackendTrip({ tripStatus: "COMPLETED" }))
        );
      })
    );

    const { result } = renderHook(() => useDieuHanhPage({ tripId: TRIP_ID }));
    await waitFor(() => expect(result.current.trip).not.toBeNull());

    act(() => result.current.requestEndTrip());
    await act(async () => {
      await result.current.confirmEndTrip();
    });

    expect(patchCalls).toBe(1);
    expect(result.current.confirmEndOpen).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import { http, HttpResponse } from "msw";

import { API_BASE_URL } from "@/api/client/base";
import { APP_CODE } from "@/api/types";
import { envelope, makeBackendTrip } from "@/test/fixtures/backend-trip";
import { server } from "@/test/msw/server";
import {
  acceptTripAPI,
  collectPassengerPaymentAPI,
  getTripAPI,
  listTripsAPI,
  rejectTripAPI,
  reportIncidentAPI,
  updateAssignmentStatusAPI,
  updatePassengerStatusAPI,
  updateTripStatusAPI,
} from "../index";

const base = API_BASE_URL;

describe("acceptTripAPI / rejectTripAPI", () => {
  it("accept gửi POST tới .../{id}/accept và map kết quả", async () => {
    let path = "";
    let method = "";
    server.use(
      http.post(`${base}/me/driver-trips/:id/accept`, ({ request, params }) => {
        path = request.url;
        method = request.method;
        return HttpResponse.json(
          envelope(makeBackendTrip({ tripId: String(params.id), assignmentStatus: "ACCEPTED" })),
        );
      }),
    );

    const result = await acceptTripAPI("trip-1");
    expect(method).toBe("POST");
    expect(new URL(path).pathname).toBe("/me/driver-trips/trip-1/accept");
    expect(result.assignmentStatus).toBe("ACCEPTED");
  });

  it("reject gửi body { wsRequest: { reason } }", async () => {
    let body: unknown;
    server.use(
      http.post(`${base}/me/driver-trips/:id/reject`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(envelope(makeBackendTrip({ assignmentStatus: "REJECTED" })));
      }),
    );

    await rejectTripAPI("trip-9", "Không kịp giờ");
    expect(body).toEqual({ wsRequest: { reason: "Không kịp giờ" } });
  });

  it("lý do rỗng vẫn gửi chuỗi rỗng (không nuốt field)", async () => {
    let body: unknown;
    server.use(
      http.post(`${base}/me/driver-trips/:id/reject`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(envelope(makeBackendTrip()));
      }),
    );
    await rejectTripAPI("trip-1", "");
    expect(body).toEqual({ wsRequest: { reason: "" } });
  });
});

describe("getTripAPI", () => {
  it("GET tới .../{id} và map chi tiết", async () => {
    let path = "";
    server.use(
      http.get(`${base}/me/driver-trips/:id`, ({ request }) => {
        path = request.url;
        return HttpResponse.json(envelope(makeBackendTrip({ passengerCount: 3 })));
      }),
    );
    const trip = await getTripAPI("trip-abc");
    expect(new URL(path).pathname).toBe("/me/driver-trips/trip-abc");
    expect(trip.passengerCount).toBe(3);
  });

  it("envelope lỗi (code ≠ 0) → DriverApiError", async () => {
    server.use(
      http.get(`${base}/me/driver-trips/:id`, () =>
        HttpResponse.json(envelope(null, APP_CODE.INVALID_TOKEN, "Hết hạn")),
      ),
    );
    await expect(getTripAPI("trip-1")).rejects.toMatchObject({
      name: "DriverApiError",
      status: 0,
      message: "Hết hạn",
    });
  });
});

describe("listTripsAPI — ghép chi tiết", () => {
  it("luôn gọi thêm chi tiết cho mỗi chuyến và gộp dữ liệu", async () => {
    let detailCalls = 0;
    server.use(
      http.get(`${base}/me/driver-trips`, () =>
        HttpResponse.json(envelope([makeBackendTrip({ tripId: "t1", routeName: "" })])),
      ),
      http.get(`${base}/me/driver-trips/:id`, ({ params }) => {
        detailCalls += 1;
        return HttpResponse.json(
          envelope(makeBackendTrip({ tripId: String(params.id), routeName: "HN - Vinh", passengerCount: 7 })),
        );
      }),
    );

    const trips = await listTripsAPI();
    expect(detailCalls).toBe(1);
    expect(trips).toHaveLength(1);
    expect(trips[0]).toMatchObject({ id: "t1", routeName: "HN - Vinh", passengerCount: 7 });
  });

  it("mảng rỗng/null không crash và không gọi chi tiết", async () => {
    let detailCalls = 0;
    server.use(
      http.get(`${base}/me/driver-trips`, () => HttpResponse.json(envelope([]))),
      http.get(`${base}/me/driver-trips/:id`, () => {
        detailCalls += 1;
        return HttpResponse.json(envelope(makeBackendTrip()));
      }),
    );
    await expect(listTripsAPI()).resolves.toEqual([]);
    expect(detailCalls).toBe(0);
  });

  it("chi tiết lỗi → giữ item thô, không văng", async () => {
    server.use(
      http.get(`${base}/me/driver-trips`, () =>
        HttpResponse.json(envelope([makeBackendTrip({ tripId: "t1", routeName: "" })])),
      ),
      http.get(`${base}/me/driver-trips/:id`, () =>
        HttpResponse.json({ message: "boom" }, { status: 500 }),
      ),
    );

    const trips = await listTripsAPI();
    expect(trips).toHaveLength(1);
    expect(trips[0].id).toBe("t1");
    expect(trips[0].routeName).toBe("");
  });

  it("danh sách lỗi (500) → DriverApiError", async () => {
    server.use(
      http.get(`${base}/me/driver-trips`, () =>
        HttpResponse.json({ message: "boom" }, { status: 500 }),
      ),
    );
    await expect(listTripsAPI()).rejects.toMatchObject({ name: "DriverApiError" });
  });
});

describe("collectPassengerPaymentAPI / updatePassengerStatusAPI — mã hoá ticketId", () => {
  it("collect-payment gửi đúng path, ticketId encode, số tiền trong body", async () => {
    let path = "";
    let body: unknown;
    server.use(
      http.post(
        `${base}/me/driver-trips/:id/passengers/:ticket/collect-payment`,
        async ({ request, params }) => {
          path = request.url;
          body = await request.json();
          return HttpResponse.json(
            envelope({
              id: String(params.ticket),
              ticketCode: "T1",
              passengerName: "A",
              passengerPhone: "0912",
              pickupAddress: "P",
              dropoffAddress: "D",
              seatCode: "A1",
              fareAmount: 200000,
              paymentCollected: true,
              collectedAmount: 200000,
              status: "CONFIRMED",
              passengerTripStatus: "PICKED_UP",
              createdAt: "2026-01-15T08:00:00+07:00",
            }),
          );
        },
      ),
    );

    const res = await collectPassengerPaymentAPI("trip-1", "t/1", 200000);
    expect(new URL(path).pathname).toBe(
      "/me/driver-trips/trip-1/passengers/t%2F1/collect-payment",
    );
    expect(body).toEqual({ wsRequest: { collectedAmount: 200000 } });
    expect(res.collectedAmount).toBe(200000);
  });

  it("update-passenger-status gửi PATCH body { status } và encode ticketId", async () => {
    let path = "";
    let method = "";
    let body: unknown;
    server.use(
      http.patch(
        `${base}/me/driver-trips/:id/passengers/:ticket/status`,
        async ({ request }) => {
          path = request.url;
          method = request.method;
          body = await request.json();
          return HttpResponse.json(
            envelope({ id: "1", ticketCode: "T1", status: "OK", passengerTripStatus: "PICKED_UP" }),
          );
        },
      ),
    );

    const res = await updatePassengerStatusAPI("trip 1", "p 2", "PICKED_UP");
    expect(method).toBe("PATCH");
    expect(new URL(path).pathname).toBe(
      "/me/driver-trips/trip%201/passengers/p%202/status",
    );
    expect(body).toEqual({ wsRequest: { status: "PICKED_UP" } });
    expect(res.passengerTripStatus).toBe("PICKED_UP");
  });
});

describe("reportIncidentAPI", () => {
  it("gửi type + description dưới wsRequest tới .../incidents", async () => {
    let path = "";
    let body: unknown;
    server.use(
      http.post(`${base}/me/driver-trips/:id/incidents`, async ({ request }) => {
        path = request.url;
        body = await request.json();
        return HttpResponse.json(
          envelope({
            id: "i1",
            tripId: "trip-1",
            type: "TRAFFIC",
            description: "Kẹt xe",
            status: "OPEN",
            openedAt: "2026-01-15T08:00:00+07:00",
          }),
        );
      }),
    );

    const res = await reportIncidentAPI("trip-1", "TRAFFIC", "Kẹt xe");
    expect(new URL(path).pathname).toBe("/me/driver-trips/trip-1/incidents");
    expect(body).toEqual({ wsRequest: { type: "TRAFFIC", description: "Kẹt xe" } });
    expect(res.type).toBe("TRAFFIC");
  });
});

describe("updateAssignmentStatusAPI / updateTripStatusAPI", () => {
  it("assignment-status patch body { status }", async () => {
    let body: unknown;
    server.use(
      http.patch(`${base}/me/driver-trips/:id/assignment-status`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(envelope(makeBackendTrip({ assignmentStatus: "ARRIVED" })));
      }),
    );
    const res = await updateAssignmentStatusAPI("trip-1", "ARRIVED");
    expect(body).toEqual({ wsRequest: { status: "ARRIVED" } });
    expect(res.assignmentStatus).toBe("ARRIVED");
  });

  it("trip-status: có actualAt thì gửi kèm, không có thì bỏ hẳn field", async () => {
    const bodies: unknown[] = [];
    server.use(
      http.patch(`${base}/me/driver-trips/:id/status`, async ({ request }) => {
        bodies.push(await request.json());
        return HttpResponse.json(envelope(makeBackendTrip({ tripStatus: "IN_PROGRESS" })));
      }),
    );

    await updateTripStatusAPI("trip-1", "IN_PROGRESS");
    await updateTripStatusAPI("trip-1", "COMPLETED", "2026-01-15T15:00:00+07:00");

    expect(bodies[0]).toEqual({ wsRequest: { status: "IN_PROGRESS" } });
    expect(bodies[1]).toEqual({
      wsRequest: { status: "COMPLETED", actualAt: "2026-01-15T15:00:00+07:00" },
    });
  });

  it("actualAt rỗng (chuỗi '') bị coi như không truyền", async () => {
    let body: unknown;
    server.use(
      http.patch(`${base}/me/driver-trips/:id/status`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(envelope(makeBackendTrip()));
      }),
    );
    await updateTripStatusAPI("trip-1", "IN_PROGRESS", "");
    expect(body).toEqual({ wsRequest: { status: "IN_PROGRESS" } });
  });
});

describe("endpoints tài xế — lỗi mạng", () => {
  it("lỗi network → DriverApiError thông báo kết nối, status 0", async () => {
    server.use(
      http.get(`${base}/me/driver-trips/:id`, () => HttpResponse.error()),
    );
    await expect(getTripAPI("trip-1")).rejects.toMatchObject({
      name: "DriverApiError",
      status: 0,
      message: "Không kết nối được máy chủ. Vui lòng thử lại.",
    });
  });
});

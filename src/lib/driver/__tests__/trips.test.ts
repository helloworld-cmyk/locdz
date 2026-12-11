import { describe, expect, it } from "vitest";

import { maskPhone } from "@/utils/format";

import {
  needsTripDetail,
  normalizeDriverTrip,
  normalizeTripDetail,
} from "../trips";

describe("normalizeDriverTrip", () => {
  it("gộp item + detail và có giá trị mặc định an toàn", () => {
    const schedule = normalizeDriverTrip({
      trip: { id: "trip-1", tripCode: "VC-1001", status: "SCHEDULED" },
      vehicle: { vehicleModel: "Ford", plateNumber: "29B-1", passengerCapacity: 16 },
      assignmentStatus: "ACCEPTED",
      passengerCount: 4,
    });

    expect(schedule).toMatchObject({
      id: "trip-1",
      tripCode: "VC-1001",
      tripStatus: "SCHEDULED",
      assignmentStatus: "ACCEPTED",
      passengerCount: 4,
      vehicleModel: "Ford",
      plateNumber: "29B-1",
      passengerCapacity: 16,
    });
    expect(schedule.departureAt).toBe("");
    expect(schedule.routeName).toBe("");
  });

  it("tính lateMinutes từ giờ khởi hành thực tế (trước đây luôn thiếu)", () => {
    const late = normalizeDriverTrip({
      trip: {
        id: "t1",
        departureAt: "2026-01-15T08:00:00+07:00",
        actualDepartureAt: "2026-01-15T08:12:00+07:00",
      },
    });
    expect(late.lateMinutes).toBe(12);

    const onTime = normalizeDriverTrip({
      trip: {
        id: "t2",
        departureAt: "2026-01-15T08:00:00+07:00",
        actualDepartureAt: "2026-01-15T07:58:00+07:00",
      },
    });
    expect(onTime.lateMinutes).toBeUndefined();

    const notDeparted = normalizeDriverTrip({
      trip: { id: "t3", departureAt: "2026-01-15T08:00:00+07:00" },
    });
    expect(notDeparted.lateMinutes).toBeUndefined();
  });

  it("detail ghi đè item và lấy được passengerCount từ danh sách hành khách", () => {
    const schedule = normalizeDriverTrip(
      { trip: { id: "trip-1" } },
      {
        trip: { id: "trip-1", tripCode: "VC-9", status: "IN_PROGRESS", routeName: "HN - Vinh" },
        vehicle: { vehicleModel: "Huyndai", plateNumber: "29B-2" },
        passengers: [{}, {}, {}],
      },
    );

    expect(schedule.tripStatus).toBe("IN_PROGRESS");
    expect(schedule.routeName).toBe("HN - Vinh");
    expect(schedule.vehicleModel).toBe("Huyndai");
    expect(schedule.passengerCount).toBe(3);
  });
});

describe("needsTripDetail", () => {
  it("cần chi tiết khi thiếu dữ liệu chuyến/xe", () => {
    expect(needsTripDetail({ trip: { id: "t" } })).toBe(true);
    expect(
      needsTripDetail({
        trip: {
          id: "t",
          departureAt: "2026-01-15T08:00:00+07:00",
          routeName: "A - B",
        },
        vehicle: {
          vehicleModel: "Ford",
          plateNumber: "29B",
          passengerCapacity: 16,
          inspectionExpiresOn: "2027-01-01",
          status: "ACTIVE",
        },
      }),
    ).toBe(false);
  });
});

describe("normalizeTripDetail", () => {
  const raw = {
    trip: {
      id: "trip-1",
      tripCode: "VC-1001",
      routeName: "",
      originAreaName: "Hà Nội",
      destinationAreaName: "Vinh",
      departureAt: "2026-01-15T08:00:00+07:00",
      expectedArrivalAt: "2026-01-15T14:00:00+07:00",
      status: "SCHEDULED",
    },
    vehicle: {
      plateNumber: "29B-12345",
      vehicleModel: "Ford Transit",
      passengerCapacity: 10,
      inspectionExpiresOn: "2027-01-01",
      color: "Trắng",
    },
    assignmentStatus: "ACCEPTED",
    passengerCount: 2,
    distanceKm: 320,
    durationMinutes: 360,
    passengers: [
      { id: "p1", passengerName: "An", passengerPhone: "0912", pickupAddress: "A", fareAmount: 200000, paymentCollected: true },
      { id: "p2", passengerName: "Bình", passengerPhone: "0987", pickupAddress: "A", fareAmount: 150000, passengerTripStatus: "PICKED_UP" },
    ],
  };

  it("dựng tuyến/stats/xe và hành khách", () => {
    const detail = normalizeTripDetail(raw);

    expect(detail.code).toBe("VC-1001");
    expect(detail.route).toBe("Hà Nội → Vinh");
    expect(detail.statusLabel).toBe("Sắp tới");
    expect(detail.totalSeats).toBe(10);
    expect(detail.stats).toContainEqual({
      label: "Ghế trống",
      value: "8 / 10",
    });
    expect(detail.stats).toContainEqual({
      label: "Thời lượng",
      value: "6 giờ",
    });
    expect(detail.stats).toContainEqual({
      label: "Quãng đường",
      value: "320 km",
    });
    expect(detail.vehicle).toEqual({
      name: "Ford Transit",
      plate: "29B-12345",
      meta: "Đăng kiểm 01/2027",
      color: "Trắng",
    });
    expect(detail.passengers[0]).toMatchObject({ picked: false, paid: true });
    expect(detail.passengers[1]).toMatchObject({ picked: true, paid: false });
    /* BUG-DRV-08: `phone` để hiển thị phải che, `phoneRaw` giữ số thật để copy. */
    expect(detail.passengers[0].phone).toBe(maskPhone("0912"));
    expect(detail.passengers[0].phone).not.toBe("0912");
    expect(detail.passengers[0].phoneRaw).toBe("0912");
    expect(detail.summary).toContainEqual({
      label: "Điểm đón",
      value: "1 điểm",
    });
  });

  it("assignment steps theo trạng thái phân công", () => {
    expect(normalizeTripDetail(raw).assignment.steps.map((s) => s.state)).toEqual([
      "done",
      "done",
      "current",
      "upcoming",
    ]);

    const rejected = normalizeTripDetail({ ...raw, assignmentStatus: "REJECTED" });
    expect(rejected.assignment.label).toBe("Đã từ chối");
    expect(rejected.assignment.steps.every((s) => s.state === "upcoming")).toBe(
      true,
    );
  });

  it("thiếu dữ liệu trả giá trị mặc định an toàn", () => {
    const detail = normalizeTripDetail({});
    expect(detail.totalSeats).toBe(16);
    expect(detail.assignmentStatus).toBe("ASSIGNED");
    expect(detail.routePoints[0].name).toBe("Điểm khởi hành");
    expect(detail.routePoints[1].name).toBe("Điểm kết thúc");
    expect(detail.passengers).toEqual([]);
    expect(detail.summary).toContainEqual({ label: "Điểm đón", value: "—" });
  });

  it("expectedRevenue ưu tiên backend, nếu thiếu thì cộng giá vé", () => {
    const withExpected = normalizeTripDetail({ ...raw, expectedRevenue: 999999 });
    expect(
      withExpected.stats.find((s) => s.label === "Tiền mặt dự kiến")?.value,
    ).toContain("999.999");

    const derived = normalizeTripDetail({ ...raw, expectedRevenue: undefined });
    expect(
      derived.stats.find((s) => s.label === "Tiền mặt dự kiến")?.value,
    ).toContain("350.000");
  });
});
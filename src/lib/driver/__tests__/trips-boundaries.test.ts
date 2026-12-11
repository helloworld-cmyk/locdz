import { describe, expect, it } from "vitest";

import { normalizeDriverTrip, normalizeTripDetail } from "../trips";

function statValue(
  detail: ReturnType<typeof normalizeTripDetail>,
  label: string,
) {
  return detail.stats.find((s) => s.label === label)?.value;
}

describe("normalizeDriverTrip — biên", () => {
  it("detail ghi đè item, thiếu trường dùng mặc định", () => {
    const schedule = normalizeDriverTrip(
      { trip: { id: "t1" } },
      { trip: { id: "t1", status: "CANCELLED", routeName: "A - B" } },
    );
    expect(schedule.tripCode).toBe("t1");
    expect(schedule.tripStatus).toBe("CANCELLED");
    expect(schedule.routeName).toBe("A - B");
    expect(schedule.assignmentStatus).toBe("ASSIGNED");
    expect(schedule.departureAt).toBe("");
  });

  it("ưu tiên vehicleModel của item khi detail thiếu xe", () => {
    const schedule = normalizeDriverTrip({
      trip: { id: "t1" },
      vehicle: { plateNumber: "29B-1" },
      passengerCount: 2,
    });
    expect(schedule.plateNumber).toBe("29B-1");
    expect(schedule.vehicleModel).toBe("");
  });
});

describe("normalizeTripDetail — biên", () => {
  it("ghế trống không âm khi đông khách", () => {
    const detail = normalizeTripDetail({
      vehicle: { passengerCapacity: 10 },
      passengerCount: 15,
    });
    expect(statValue(detail, "Ghế trống")).toBe("0 / 10");
    expect(detail.totalSeats).toBe(10);
  });

  it("expectedRevenue = 0 được tôn trọng (không suy từ vé)", () => {
    const detail = normalizeTripDetail({
      expectedRevenue: 0,
      passengers: [{ fareAmount: 250000 }],
    });
    expect(statValue(detail, "Tiền mặt dự kiến")).toContain("0");
  });

  it("route suy từ origin/destination khi thiếu routeName; trùng điểm thì lấy 1 tên", () => {
    expect(
      normalizeTripDetail({
        trip: { originAreaName: "Hà Nội", destinationAreaName: "Vinh" },
      }).route,
    ).toBe("Hà Nội → Vinh");

    expect(
      normalizeTripDetail({
        trip: { originAreaName: "Hà Nội", destinationAreaName: "Hà Nội" },
      }).route,
    ).toBe("Hà Nội");
  });

  it("assignmentStatus lạ rơi về ASSIGNED", () => {
    const detail = normalizeTripDetail({ assignmentStatus: "WHATEVER" });
    expect(detail.assignment.label).toBe("Chưa nhận lệnh");
    expect(detail.assignmentStatus).toBe("WHATEVER");
  });

  it("assignment COMPLETED đánh dấu tất cả bước hoàn thành, không có bước hiện tại", () => {
    const detail = normalizeTripDetail({ assignmentStatus: "COMPLETED" });
    expect(detail.assignment.steps.map((s) => s.state)).toEqual([
      "done",
      "done",
      "done",
      "done",
    ]);
  });

  it("hành khách picked/paid theo trạng thái và tiền thu", () => {
    const detail = normalizeTripDetail({
      passengers: [
        { id: "1", passengerTripStatus: "DROPPED_OFF", paymentCollected: false, collectedAmount: 50000 },
        { id: "2", passengerTripStatus: "PICKED_UP", paymentCollected: null, collectedAmount: null },
      ],
    });
    expect(detail.passengers[0]).toMatchObject({ picked: true, paid: true });
    expect(detail.passengers[1]).toMatchObject({ picked: true, paid: false });
  });

  it.fails(
    "BUG-DRV-05: passengerCapacity âm tạo totalSeats âm và 'Ghế trống' vượt tổng ghế",
    () => {
      // passengerCount âm ⇒ availableSeats > totalSeats ("13 / 10" bất khả thi).
      const negativePassengers = normalizeTripDetail({
        vehicle: { passengerCapacity: 10 },
        passengerCount: -3,
      });
      const value = statValue(negativePassengers, "Ghế trống") ?? "";
      const [available, total] = value.split(" / ").map(Number);
      expect(available).toBeLessThanOrEqual(total);

      // passengerCapacity âm ⇒ totalSeats âm.
      const negativeCapacity = normalizeTripDetail({
        vehicle: { passengerCapacity: -5 },
        passengerCount: 2,
      });
      expect(negativeCapacity.totalSeats).toBeGreaterThan(0);
    },
  );
});

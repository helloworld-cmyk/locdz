import { describe, expect, it } from "vitest";

import { makeOperateData, makePassenger } from "@/test/fixtures/operate-trip";
import { normalizeOperateTrip } from "../operate";

function summaryValue(trip: ReturnType<typeof normalizeOperateTrip>, label: string) {
  return trip.summary.find((item) => item.label === label)?.value;
}

describe("normalizeOperateTrip — dữ liệu vận hành chuyến", () => {
  it("map chuyến, xe, hành khách và tiến độ cơ bản", () => {
    const trip = normalizeOperateTrip(makeOperateData());

    expect(trip.code).toBe("VC-1001");
    expect(trip.from).toBe("Hà Nội");
    expect(trip.to).toBe("Vinh");
    expect(trip.status).toBe("Đang chạy");
    expect(trip.tripStatus).toBe("IN_PROGRESS");
    expect(trip.vehicle).toBe("29B-12345");
    expect(trip.passengers).toHaveLength(2);
    expect(trip.progress).toMatchObject({
      boarded: 0,
      totalPassengers: 2,
      stopsDone: 0,
      totalStops: 2,
      percent: 0,
      cashCollected: 0,
    });
  });

  it("che SĐT, định dạng giá và trạng thái hành khách", () => {
    const trip = normalizeOperateTrip(makeOperateData());
    expect(trip.passengers[0]).toMatchObject({
      initial: "N",
      name: "Nguyễn Văn A",
      phoneMasked: "0912 *** 678",
      status: "cho-don",
      paid: false,
      amount: 0,
      fareAmount: 250000,
      paymentMethod: "Tiền mặt",
    });
    expect(trip.passengers[0].fare).toContain("250.000");
  });

  it("tính tiến độ khi có hành khách đã đón/đã trả", () => {
    const trip = normalizeOperateTrip(
      makeOperateData({
        passengers: [
          makePassenger({ id: "1", passengerTripStatus: "PICKED_UP" }),
          makePassenger({ id: "2", passengerTripStatus: "DROPPED_OFF" }),
        ],
      }),
    );

    expect(trip.progress).toMatchObject({
      boarded: 1,
      stopsDone: 2,
      percent: 100,
    });
  });

  it("không chia 0 khi chuyến không có hành khách", () => {
    const trip = normalizeOperateTrip(makeOperateData({ passengers: [] }));
    expect(trip.progress).toMatchObject({
      totalPassengers: 0,
      percent: 0,
      cashCollected: 0,
    });
    expect(summaryValue(trip, "Số khách")).toBe("0 khách");
  });

  it("paid đúng khi paymentCollected=true hoặc collectedAmount>0", () => {
    const trip = normalizeOperateTrip(
      makeOperateData({
        passengers: [
          makePassenger({ id: "1", paymentCollected: true, collectedAmount: 0 }),
          makePassenger({ id: "2", paymentCollected: false, collectedAmount: 120000 }),
        ],
      }),
    );

    expect(trip.passengers[0].paid).toBe(true);
    expect(trip.passengers[1].paid).toBe(true);
    expect(trip.progress.cashCollected).toBe(120000);
  });

  it("thiếu toàn bộ dữ liệu không làm crash", () => {
    const trip = normalizeOperateTrip({});
    expect(trip.code).toBe("");
    expect(trip.from).toBe("");
    expect(trip.to).toBe("");
    expect(trip.status).toBe("—");
    expect(trip.vehicle).toBe("Xe");
    expect(trip.passengers).toEqual([]);
    expect(trip.stops.map((stop) => stop.name)).toEqual([
      "Điểm khởi hành",
      "Điểm kết thúc",
    ]);
  });

  it("trạng thái stop theo trạng thái chuyến", () => {
    const inProgress = normalizeOperateTrip(makeOperateData());
    expect(inProgress.stops[0].state).toBe("done");
    expect(inProgress.stops[1].state).toBe("end");

    const completed = normalizeOperateTrip(
      makeOperateData({
        trip: { ...makeOperateData().trip, status: "COMPLETED" },
      }),
    );
    expect(completed.stops.map((stop) => stop.state)).toEqual(["done", "done"]);
  });

  it(
    "BUG-DRV-02: 'Tiền mặt dự kiến' phải cộng theo giá vé, không phải tiền đã thu",
    () => {
      const trip = normalizeOperateTrip(makeOperateData());
      // 2 hành khách × 250.000đ chưa thu → dự kiến 500.000đ, hiện đang ra 0đ.
      expect(summaryValue(trip, "Tiền mặt dự kiến")).toContain("500.000");
    },
  );
});
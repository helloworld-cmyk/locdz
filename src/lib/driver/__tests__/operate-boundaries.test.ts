import { describe, expect, it } from "vitest";

import { makeOperateData, makePassenger } from "@/test/fixtures/operate-trip";
import { normalizeOperateTrip } from "../operate";

function summaryValue(
  trip: ReturnType<typeof normalizeOperateTrip>,
  label: string,
) {
  return trip.summary.find((item) => item.label === label)?.value;
}

describe("normalizeOperateTrip — biên tiến độ", () => {
  it("percent làm tròn tới số nguyên gần nhất", () => {
    const oneOfThree = normalizeOperateTrip(
      makeOperateData({
        passengers: [
          makePassenger({ id: "1", passengerTripStatus: "PICKED_UP" }),
          makePassenger({ id: "2" }),
          makePassenger({ id: "3" }),
        ],
      }),
    );
    expect(oneOfThree.progress.percent).toBe(33);

    const twoOfThree = normalizeOperateTrip(
      makeOperateData({
        passengers: [
          makePassenger({ id: "1", passengerTripStatus: "PICKED_UP" }),
          makePassenger({ id: "2", passengerTripStatus: "DROPPED_OFF" }),
          makePassenger({ id: "3" }),
        ],
      }),
    );
    expect(twoOfThree.progress.percent).toBe(67);
  });

  it("stopsDone bị chặn bởi totalStops(=2) khi nhiều khách đã trả", () => {
    const trip = normalizeOperateTrip(
      makeOperateData({
        passengers: [
          makePassenger({ id: "1", passengerTripStatus: "DROPPED_OFF" }),
          makePassenger({ id: "2", passengerTripStatus: "DROPPED_OFF" }),
          makePassenger({ id: "3", passengerTripStatus: "DROPPED_OFF" }),
        ],
      }),
    );
    expect(trip.progress.stopsDone).toBe(2);
    expect(trip.progress.totalStops).toBe(2);
    expect(trip.progress.percent).toBe(100);
  });

  it("totalStops = 2 kể cả khi chuyến rỗng khách", () => {
    const trip = normalizeOperateTrip(makeOperateData({ passengers: [] }));
    expect(trip.progress.totalStops).toBe(2);
    expect(trip.progress.stopsDone).toBe(0);
  });

  it("tiền thu chỉ cộng khi đã trả (paid) và theo collectedAmount", () => {
    const trip = normalizeOperateTrip(
      makeOperateData({
        passengers: [
          makePassenger({ id: "1", collectedAmount: 100000, paymentCollected: false }),
          makePassenger({ id: "2", collectedAmount: 0, paymentCollected: true }),
          makePassenger({ id: "3", collectedAmount: 250000, paymentCollected: true }),
        ],
      }),
    );
    expect(trip.passengers[0].paid).toBe(true);
    expect(trip.passengers[1].paid).toBe(true);
    expect(trip.progress.cashCollected).toBe(100000 + 0 + 250000);
  });
});

describe("normalizeOperateTrip — biên dữ liệu xấu", () => {
  it("giá vé/tiền thu NaN hoặc âm không làm hỏng số", () => {
    const trip = normalizeOperateTrip(
      makeOperateData({
        passengers: [
          makePassenger({ id: "1", fareAmount: Number.NaN, collectedAmount: Number.NaN }),
          makePassenger({ id: "2", fareAmount: -100, collectedAmount: -50 }),
        ],
      }),
    );
    expect(trip.passengers[0].fare).toContain("0");
    expect(trip.passengers[0].amount).toBe(0);
    expect(trip.passengers[0].paid).toBe(false);
    expect(trip.passengers[1].paid).toBe(false);
    expect(trip.progress.cashCollected).toBe(0);
  });

  it("tên rỗng → initial '?', SĐT rỗng giữ nguyên hành vi maskPhone", () => {
    const trip = normalizeOperateTrip(
      makeOperateData({
        passengers: [makePassenger({ id: "1", passengerName: "", passengerPhone: "" })],
      }),
    );
    expect(trip.passengers[0].initial).toBe("?");
    expect(trip.passengers[0].name).toBe("");
  });

  it("ưu tiên biển số rồi tới model, cuối cùng 'Xe'", () => {
    expect(
      normalizeOperateTrip(
        makeOperateData({ vehicle: { plateNumber: "", vehicleModel: "Huyndai" } }),
      ).vehicle,
    ).toBe("Huyndai");
    expect(normalizeOperateTrip(makeOperateData({ vehicle: {} })).vehicle).toBe("Xe");
  });

  it("trạng thái lạ hiển thị nguyên văn, thiếu → '—'", () => {
    expect(
      normalizeOperateTrip(
        makeOperateData({ trip: { ...makeOperateData().trip, status: "TERMINATED" } }),
      ).status,
    ).toBe("TERMINATED");
    expect(
      normalizeOperateTrip(
        makeOperateData({ trip: { ...makeOperateData().trip, status: undefined } }),
      ).status,
    ).toBe("—");
  });

  it("stop cuối là 'end' khi chuyến chưa COMPLETED", () => {
    const cancelled = normalizeOperateTrip(
      makeOperateData({ trip: { ...makeOperateData().trip, status: "CANCELLED" } }),
    );
    expect(cancelled.stops.map((s) => s.state)).toEqual(["active", "end"]);
  });

  it("summary luôn có 5 mục theo thứ tự nhãn", () => {
    const trip = normalizeOperateTrip(makeOperateData());
    expect(trip.summary.map((s) => s.label)).toEqual([
      "Số khách",
      "Đã đón / trả",
      "Xe",
      "Đã thu",
      "Tiền mặt dự kiến",
    ]);
    expect(summaryValue(trip, "Đã đón / trả")).toBe("0 / 0");
  });
});

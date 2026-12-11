import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Trip } from "@/types";
import { makeScheduleTrip } from "@/test/fixtures/schedule-trips";
import {
  addDays,
  assignmentFromStatus,
  buildWeekDays,
  formatLongDate,
  formatShortDate,
  formatWeekRange,
  mapTripStatus,
  periodFromTime,
  pickFocusDate,
  relativeWeekLabel,
  scheduleTripToTrip,
  startOfWeek,
  toDateKey,
  todayKey,
  tripsForDate,
} from "../schedule";

describe("tiện ích ngày/tuần", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-15T08:00:00+07:00"));
  });
  afterEach(() => vi.useRealTimers());

  it("toDateKey/todayKey theo múi giờ HCM", () => {
    expect(todayKey()).toBe("2026-01-15");
    expect(toDateKey(new Date("2026-01-15T23:00:00+07:00"))).toBe("2026-01-15");
  });

  it("addDays qua ranh giới tháng/năm", () => {
    expect(addDays("2026-01-31", 1)).toBe("2026-02-01");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-01-01", -1)).toBe("2025-12-31");
  });

  it("startOfWeek luôn về thứ Hai", () => {
    expect(startOfWeek("2026-01-15")).toBe("2026-01-12");
    expect(startOfWeek("2026-01-18")).toBe("2026-01-12");
    expect(startOfWeek("2026-01-12")).toBe("2026-01-12");
  });

  it("format short/long/range", () => {
    expect(formatShortDate("2026-01-05")).toBe("05/01");
    expect(formatLongDate("2026-01-05")).toBe("05/01/2026");
    expect(formatWeekRange("2026-01-12")).toBe("12/01 – 18/01");
  });

  it("relativeWeekLabel nhận diện tuần này/trước/sau", () => {
    expect(relativeWeekLabel("2026-01-12")).toBe("Tuần này");
    expect(relativeWeekLabel("2026-01-05")).toBe("Tuần trước");
    expect(relativeWeekLabel("2026-01-19")).toBe("Tuần sau");
    expect(relativeWeekLabel("2026-02-02")).toBe("Tuần 02/02");
  });

  it("periodFromTime chia buổi trong ngày", () => {
    expect(periodFromTime("07:30")).toBe("Sáng");
    expect(periodFromTime("12:00")).toBe("Trưa");
    expect(periodFromTime("13:00")).toBe("Trưa");
    expect(periodFromTime("14:00")).toBe("Chiều");
    expect(periodFromTime("18:00")).toBe("Tối");
    expect(periodFromTime("abc")).toBe("Sáng");
  });
});

describe("mapTripStatus / assignmentFromStatus", () => {
  it("map trạng thái chuyến và phân công", () => {
    expect(mapTripStatus("IN_PROGRESS", "ASSIGNED")).toBe("dang-chay");
    expect(mapTripStatus("COMPLETED", "ACCEPTED")).toBe("hoan-thanh");
    expect(mapTripStatus("CANCELLED", "ACCEPTED")).toBe("da-huy");
    expect(mapTripStatus("SCHEDULED", "ASSIGNED")).toBe("chua-nhan");
    expect(mapTripStatus("SCHEDULED", "ACCEPTED")).toBe("da-nhan");
    expect(mapTripStatus("SCHEDULED", "PREPARING")).toBe("chuan-bi");
    expect(mapTripStatus("SCHEDULED", "ARRIVED")).toBe("co-mat");
    expect(mapTripStatus("SCHEDULED", "REJECTED")).toBe("da-huy");
    expect(mapTripStatus("SCHEDULED", "UNKNOWN")).toBe("khac");
  });

  it(
    "BUG-DRV-03: chuyến TERMINATED phải hiển thị đã kết thúc, không phải 'sắp tới'",
    () => {
      expect(mapTripStatus("TERMINATED", "ACCEPTED")).not.toBe("da-nhan");
    },
  );

  it("suy ra trạng thái phân công từ Trip", () => {
    const base: Trip = {
      id: "t",
      time: "08:00",
      period: "Sáng",
      from: "Hà Nội",
      to: "Vinh",
      passengers: "0",
      vehicle: "Xe",
      status: "chua-nhan",
    };

    expect(
      assignmentFromStatus({ ...base, driverTripStatus: "IN_PROGRESS" }),
    ).toBe("IN_PROGRESS");
    expect(
      assignmentFromStatus({ ...base, driverTripStatus: "COMPLETED" }),
    ).toBe("COMPLETED");
    expect(
      assignmentFromStatus({ ...base, driverTripStatus: "CANCELLED" }),
    ).toBe("REJECTED");
    expect(assignmentFromStatus({ ...base, assignmentStatus: "ARRIVED" })).toBe(
      "ARRIVED",
    );
    expect(assignmentFromStatus({ ...base, status: "da-nhan" })).toBe(
      "ACCEPTED",
    );
  });
});

describe("scheduleTripToTrip / tripsForDate / pickFocusDate / buildWeekDays", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-15T08:00:00+07:00"));
  });
  afterEach(() => vi.useRealTimers());

  it("chuyển ScheduleTrip sang Trip hiển thị", () => {
    const trip = scheduleTripToTrip(makeScheduleTrip());
    expect(trip).toMatchObject({
      id: "trip-1",
      time: "08:00",
      period: "Sáng",
      from: "Hà Nội",
      to: "Vinh",
      passengers: "5",
      vehicle: "Ford Transit",
      status: "chua-nhan",
      tripCode: "VC-1001",
    });
  });

  it("giữ lateMinutes khi chuyển ScheduleTrip sang Trip", () => {
    expect(
      scheduleTripToTrip(makeScheduleTrip({ lateMinutes: 12 })).lateMinutes,
    ).toBe(12);
    expect(
      scheduleTripToTrip(makeScheduleTrip()).lateMinutes,
    ).toBeUndefined();
  });

  it("tripsForDate lọc đúng ngày và sắp xếp theo giờ", () => {
    const trips = [
      makeScheduleTrip({ id: "b", departureAt: "2026-01-15T10:00:00+07:00" }),
      makeScheduleTrip({ id: "a", departureAt: "2026-01-15T07:00:00+07:00" }),
      makeScheduleTrip({ id: "c", departureAt: "2026-01-16T07:00:00+07:00" }),
    ];
    expect(tripsForDate(trips, "2026-01-15").map((trip) => trip.id)).toEqual([
      "a",
      "b",
    ]);
  });

  it("tripsForDate bỏ qua ngày không hợp lệ", () => {
    expect(
      tripsForDate([makeScheduleTrip({ departureAt: "abc" })], "2026-01-15"),
    ).toEqual([]);
  });

  it("pickFocusDate chọn ngày gần nhất trong tương lai, nếu không có thì lấy cuối", () => {
    const trips = [
      makeScheduleTrip({ id: "past", departureAt: "2026-01-10T08:00:00+07:00" }),
      makeScheduleTrip({ id: "future", departureAt: "2026-01-20T08:00:00+07:00" }),
    ];
    expect(pickFocusDate(trips, "2026-01-15")).toBe("2026-01-20");

    const onlyPast = [
      makeScheduleTrip({ id: "past", departureAt: "2026-01-10T08:00:00+07:00" }),
    ];
    expect(pickFocusDate(onlyPast, "2026-01-15")).toBe("2026-01-10");
    expect(pickFocusDate([], "2026-01-15")).toBe("2026-01-15");
  });

  it("buildWeekDays trả 7 ngày, đánh dấu hôm nay và gán chuyến", () => {
    const days = buildWeekDays("2026-01-12", [makeScheduleTrip()], "2026-01-15");

    expect(days).toHaveLength(7);
    expect(days[0]).toMatchObject({ dateKey: "2026-01-12", shortName: "T2" });
    expect(days[3]).toMatchObject({
      dateKey: "2026-01-15",
      isToday: true,
      longName: "Thứ Năm",
    });
    expect(days[3].trips[0].id).toBe("trip-1");
    expect(days[0].trips).toEqual([]);
  });
});
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Trip } from "@/types";
import { makeScheduleTrip } from "@/test/fixtures/schedule-trips";
import {
  addDays,
  assignmentFromStatus,
  buildWeekDays,
  formatWeekRange,
  mapTripStatus,
  periodFromTime,
  pickFocusDate,
  relativeWeekLabel,
  startOfWeek,
  toDateKey,
  todayKey,
} from "../schedule";

describe("periodFromTime — biên buổi trong ngày", () => {
  it("phân chia đúng các mốc 12/14/18", () => {
    expect(periodFromTime("00:00")).toBe("Sáng");
    expect(periodFromTime("11:59")).toBe("Sáng");
    expect(periodFromTime("12:00")).toBe("Trưa");
    expect(periodFromTime("13:59")).toBe("Trưa");
    expect(periodFromTime("14:00")).toBe("Chiều");
    expect(periodFromTime("17:59")).toBe("Chiều");
    expect(periodFromTime("18:00")).toBe("Tối");
    expect(periodFromTime("23:59")).toBe("Tối");
  });

  it("dữ liệu lạ → mặc định Sáng", () => {
    expect(periodFromTime("")).toBe("Sáng");
    expect(periodFromTime("9:00")).toBe("Sáng");
    expect(periodFromTime("abc")).toBe("Sáng");
  });
});

describe("mapTripStatus — biên trạng thái", () => {
  it("ưu tiên trạng thái chuyến hơn trạng thái phân công", () => {
    expect(mapTripStatus("IN_PROGRESS", "REJECTED")).toBe("dang-chay");
    expect(mapTripStatus("COMPLETED", "ASSIGNED")).toBe("hoan-thanh");
    expect(mapTripStatus("CANCELLED", "ASSIGNED")).toBe("da-huy");
  });

  it("thiếu trạng thái chuyến thì suy từ phân công", () => {
    expect(mapTripStatus(undefined, "ASSIGNED")).toBe("chua-nhan");
    expect(mapTripStatus(undefined, "ACCEPTED")).toBe("da-nhan");
    expect(mapTripStatus(undefined, "ARRIVED")).toBe("co-mat");
  });

  it("DRAFT/SCHEDULED rơi về phân công; cả hai lạ → khac", () => {
    expect(mapTripStatus("DRAFT", "ACCEPTED")).toBe("da-nhan");
    expect(mapTripStatus("SCHEDULED", "ASSIGNED")).toBe("chua-nhan");
    expect(mapTripStatus(undefined, undefined)).toBe("khac");
    expect(mapTripStatus("WHATEVER", "WHATEVER")).toBe("khac");
  });
});

describe("assignmentFromStatus", () => {
  const base: Trip = {
    id: "t",
    time: "08:00",
    period: "Sáng",
    from: "A",
    to: "B",
    passengers: "0",
    vehicle: "Xe",
    status: "chua-nhan",
  };

  it("suy từ status hiển thị khi không có assignmentStatus", () => {
    expect(assignmentFromStatus({ ...base, status: "chua-nhan" })).toBe("ASSIGNED");
    expect(assignmentFromStatus({ ...base, status: "da-nhan" })).toBe("ACCEPTED");
    expect(assignmentFromStatus({ ...base, status: "chuan-bi" })).toBe("PREPARING");
    expect(assignmentFromStatus({ ...base, status: "co-mat" })).toBe("ARRIVED");
    expect(assignmentFromStatus({ ...base, status: "khac" })).toBe("");
  });

  it("ưu tiên assignmentStatus khi có sẵn", () => {
    expect(
      assignmentFromStatus({ ...base, assignmentStatus: "REPLACED", status: "khac" }),
    ).toBe("REPLACED");
  });

  it("driverTripStatus kết thúc thắng status hiển thị", () => {
    expect(
      assignmentFromStatus({ ...base, driverTripStatus: "COMPLETED", status: "da-nhan" }),
    ).toBe("COMPLETED");
    expect(
      assignmentFromStatus({ ...base, driverTripStatus: "CANCELLED", status: "da-nhan" }),
    ).toBe("REJECTED");
  });
});

describe("tiện ích ngày/tuần — biên", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-15T08:00:00+07:00"));
  });
  afterEach(() => vi.useRealTimers());

  it("todayKey/toDateKey theo TZ HCM", () => {
    expect(todayKey()).toBe("2026-01-15");
    expect(toDateKey(new Date("2026-01-15T16:59:00Z"))).toBe("2026-01-15");
    expect(toDateKey(new Date("2026-01-15T17:00:00Z"))).toBe("2026-01-16");
  });

  it("startOfWeek về thứ Hai kể cả khi bắt đầu từ Chủ Nhật", () => {
    expect(startOfWeek("2026-01-11")).toBe("2026-01-05");
    expect(startOfWeek("2026-01-12")).toBe("2026-01-12");
  });

  it("addDays xử lý âm và ranh giới tháng", () => {
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(addDays("2026-01-15", 0)).toBe("2026-01-15");
  });

  it("formatWeekRange bắc qua tháng", () => {
    expect(formatWeekRange("2026-01-29")).toBe("29/01 – 04/02");
  });

  it("relativeWeekLabel nhãn xa", () => {
    expect(relativeWeekLabel("2026-01-19")).toBe("Tuần sau");
    expect(relativeWeekLabel("2026-01-05")).toBe("Tuần trước");
    expect(relativeWeekLabel("2026-02-09")).toBe("Tuần 09/02");
  });

  it("pickFocusDate chọn ngày >= today gần nhất", () => {
    const trips = [
      makeScheduleTrip({ id: "a", departureAt: "2026-01-20T08:00:00+07:00" }),
      makeScheduleTrip({ id: "b", departureAt: "2026-01-18T08:00:00+07:00" }),
      makeScheduleTrip({ id: "c", departureAt: "2026-01-10T08:00:00+07:00" }),
    ];
    expect(pickFocusDate(trips, "2026-01-15")).toBe("2026-01-18");
  });

  it("buildWeekDays không lỗi khi không có chuyến", () => {
    const days = buildWeekDays("2026-01-12", [], "2026-01-15");
    expect(days).toHaveLength(7);
    expect(days.every((day) => day.trips.length === 0)).toBe(true);
    expect(days.filter((day) => day.isToday)).toHaveLength(1);
  });
});

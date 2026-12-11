import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { ScheduleDay } from "@/app/(driver)/_utils/schedule";
import type { Trip } from "@/types";

import { ScheduleBoard } from "../schedule-board";

const TODAY = "2026-01-12";

function makeDay(
  dateKey: string,
  trips: Trip[] = [],
  overrides: Partial<ScheduleDay> = {},
): ScheduleDay {
  return {
    index: 0,
    shortName: "T2",
    longName: "Thứ Hai",
    date: dateKey.slice(8, 10),
    dateKey,
    dateLabel: `${dateKey.slice(8, 10)}/${dateKey.slice(5, 7)}`,
    isToday: dateKey === TODAY,
    trips,
    ...overrides,
  };
}

const TRIP: Trip = {
  id: "trip-1",
  time: "08:00",
  period: "Sáng",
  from: "Hà Nội",
  to: "Vinh",
  passengers: "5",
  vehicle: "Ford Transit",
  status: "chua-nhan",
};

function setup(overrides: Record<string, unknown> = {}) {
  const selectedDay = (overrides.selectedDay as ScheduleDay) ?? makeDay(TODAY);
  const props = {
    loading: false,
    error: null,
    actionError: null,
    pendingTripId: null,
    today: TODAY,
    weekDays: [
      selectedDay,
      makeDay("2026-01-14", [], { shortName: "T3", longName: "Thứ Ba" }),
    ],
    selectedDay,
    selectedDate: selectedDay.dateKey,
    weekLabel: "Tuần này",
    weekRange: "12/01 – 18/01",
    reload: vi.fn().mockResolvedValue(undefined),
    goToPreviousWeek: vi.fn(),
    goToNextWeek: vi.fn(),
    goToDate: vi.fn(),
    clearActionError: vi.fn(),
    acceptTrip: vi.fn().mockResolvedValue(true),
    rejectTrip: vi.fn().mockResolvedValue(true),
    setAssignmentStatus: vi.fn().mockResolvedValue(true),
    setTripStatus: vi.fn().mockResolvedValue(true),
    ...overrides,
  };

  render(
    <ScheduleBoard
      loading={props.loading as boolean}
      error={props.error as string | null}
      actionError={props.actionError as string | null}
      pendingTripId={props.pendingTripId as string | null}
      today={props.today as string}
      weekDays={props.weekDays as ScheduleDay[]}
      selectedDay={selectedDay}
      selectedDate={props.selectedDate as string}
      weekLabel={props.weekLabel as string}
      weekRange={props.weekRange as string}
      reload={props.reload as () => Promise<void>}
      goToPreviousWeek={props.goToPreviousWeek as () => void}
      goToNextWeek={props.goToNextWeek as () => void}
      goToDate={props.goToDate as (dateKey: string) => void}
      clearActionError={props.clearActionError as () => void}
      acceptTrip={props.acceptTrip as (trip: Trip) => Promise<boolean>}
      rejectTrip={
        props.rejectTrip as (trip: Trip, reason: string) => Promise<boolean>
      }
      setAssignmentStatus={
        props.setAssignmentStatus as (
          trip: Trip,
          status: "PREPARING" | "ARRIVED",
        ) => Promise<boolean>
      }
      setTripStatus={
        props.setTripStatus as (
          trip: Trip,
          status: "IN_PROGRESS" | "COMPLETED",
        ) => Promise<boolean>
      }
    />,
  );

  return props;
}

describe("ScheduleBoard — bảng lịch chạy tuần", () => {
  it("đang tải: hiển thị skeleton thay cho danh sách/empty state", () => {
    setup({ loading: true });

    expect(document.querySelectorAll(".animate-pulse")).toHaveLength(2);
    expect(
      screen.queryByText("Hôm nay chưa có chuyến được phân công."),
    ).not.toBeInTheDocument();
  });

  it("lỗi tải: hiện thông báo và nút thử lại gọi reload", async () => {
    const user = userEvent.setup();
    const props = setup({ error: "Không tải được lịch chạy" });

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Không tải được lịch chạy",
    );

    await user.click(screen.getByRole("button", { name: "Thử lại" }));
    expect(props.reload).toHaveBeenCalledTimes(1);
  });

  it("hôm nay không có chuyến: hiện empty state riêng", () => {
    setup();

    expect(
      screen.getByText("Hôm nay chưa có chuyến được phân công."),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Về hôm nay" }),
    ).not.toBeInTheDocument();
  });

  it("ngày khác không có chuyến: hiện empty state và nút 'Về hôm nay'", async () => {
    const user = userEvent.setup();
    const day = makeDay("2026-01-13", [], { isToday: false });
    const props = setup({ selectedDay: day, selectedDate: "2026-01-13" });

    expect(
      screen.getByText("Chưa có chuyến được phân công trong ngày này."),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Về hôm nay" }));
    expect(props.goToDate).toHaveBeenCalledWith(TODAY);
  });

  it("có chuyến: render TripCard với liên kết chi tiết", () => {
    const day = makeDay(TODAY, [TRIP]);
    setup({ selectedDay: day, selectedDate: TODAY });

    expect(screen.getByRole("link")).toHaveAttribute(
      "href",
      "/chuyen?tripId=trip-1",
    );
    expect(screen.getByText("1 chuyến")).toBeInTheDocument();
  });

  it("lỗi thao tác: hiện alert và nút đóng gọi clearActionError", async () => {
    const user = userEvent.setup();
    const props = setup({ actionError: "Nhận chuyến thất bại" });

    expect(screen.getByRole("alert")).toHaveTextContent("Nhận chuyến thất bại");

    await user.click(screen.getByRole("button", { name: "Đóng thông báo" }));
    expect(props.clearActionError).toHaveBeenCalledTimes(1);
  });

  it("điều hướng tuần: gọi prev/next", async () => {
    const user = userEvent.setup();
    const props = setup();

    await user.click(screen.getByRole("button", { name: "Xem tuần trước" }));
    await user.click(screen.getByRole("button", { name: "Xem tuần sau" }));

    expect(props.goToPreviousWeek).toHaveBeenCalledTimes(1);
    expect(props.goToNextWeek).toHaveBeenCalledTimes(1);
  });

  it("chọn ngày trong tuần gọi goToDate", async () => {
    const user = userEvent.setup();
    const day = makeDay(TODAY);
    const props = setup({ selectedDay: day, selectedDate: TODAY });

    await user.click(
      screen.getByRole("button", { name: "Thứ Ba, 14/01" }),
    );

    expect(props.goToDate).toHaveBeenCalledWith("2026-01-14");
  });

  it("ngày đang chọn có aria-pressed=true", () => {
    const day = makeDay(TODAY);
    setup({ selectedDay: day, selectedDate: TODAY });

    expect(
      screen.getByRole("button", { name: "Thứ Hai, 12/01" }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("bấm từ chối mở RejectTripModal, Escape đóng và dọn lỗi", async () => {
    const user = userEvent.setup();
    const day = makeDay(TODAY, [TRIP]);
    const props = setup({ selectedDay: day, selectedDate: TODAY });

    await user.click(screen.getByRole("button", { name: "Từ chối chuyến" }));

    expect(
      screen.getByRole("heading", { name: "Từ chối chuyến" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Hà Nội → Vinh · 08:00")).toBeInTheDocument();

    await user.keyboard("{Escape}");
    await waitFor(() =>
      expect(
        screen.queryByRole("heading", { name: "Từ chối chuyến" }),
      ).not.toBeInTheDocument(),
    );
    expect(props.clearActionError).toHaveBeenCalled();
  });

  it("DatePicker có nhãn ngày đang chọn", () => {
    const day = makeDay(TODAY);
    setup({ selectedDay: day, selectedDate: TODAY });

    expect(
      screen.getByRole("combobox", {
        name: "Chọn ngày xem lịch chạy, đang chọn 12/01",
      }),
    ).toBeInTheDocument();
  });
});
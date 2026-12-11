import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { Trip, TripStatus } from "@/types";

import { TripCard } from "../trip-card";

function makeTrip(overrides: Partial<Trip> = {}): Trip {
  return {
    id: "trip-1",
    time: "08:00",
    period: "Sáng",
    from: "Hà Nội",
    to: "Vinh",
    passengers: "5",
    vehicle: "Ford Transit",
    status: "chua-nhan",
    ...overrides,
  };
}

describe("TripCard — thẻ chuyến trong lịch chạy", () => {
  it("hiển thị giờ, tuyến, số khách, xe và liên kết chi tiết", () => {
    render(<TripCard trip={makeTrip()} />);

    expect(screen.getByRole("link")).toHaveAttribute(
      "href",
      "/chuyen?tripId=trip-1",
    );
    expect(screen.getByText("08:00")).toBeInTheDocument();
    expect(screen.getByText("Hà Nội")).toBeInTheDocument();
    expect(screen.getByText("Vinh")).toBeInTheDocument();
    expect(screen.getByText("5 khách")).toBeInTheDocument();
    expect(screen.getByText("Ford Transit")).toBeInTheDocument();
  });

  it("không có điểm đến/xe: ẩn phần tương ứng", () => {
    render(<TripCard trip={makeTrip({ to: "", vehicle: "" })} />);

    expect(screen.queryByText("Vinh")).not.toBeInTheDocument();
    expect(screen.queryByText("Ford Transit")).not.toBeInTheDocument();
  });

  it("hiển thị mã chuyến và cảnh báo trễ khi có", () => {
    render(
      <TripCard trip={makeTrip({ tripCode: "VC-1001", lateMinutes: 12 })} />,
    );

    expect(screen.getByText("VC-1001")).toBeInTheDocument();
    expect(screen.getByText("Trễ 12'")).toBeInTheDocument();
  });

  it("không có lateMinutes thì không hiện cảnh báo trễ", () => {
    render(<TripCard trip={makeTrip({ lateMinutes: 0 })} />);

    expect(screen.queryByText(/Trễ/)).not.toBeInTheDocument();
  });

  it.each<[TripStatus, string]>([
    ["chua-nhan", "Chưa nhận lệnh"],
    ["da-nhan", "Đã nhận lệnh"],
    ["chuan-bi", "Đang chuẩn bị"],
    ["co-mat", "Đã có mặt"],
    ["dang-chay", "Đang chạy"],
    ["hoan-thanh", "Hoàn thành"],
    ["da-huy", "Đã huỷ / từ chối"],
    ["khac", "Đã phân công"],
  ])("trạng thái %s hiển thị nhãn %s", (status, label) => {
    render(<TripCard trip={makeTrip({ status })} />);

    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it("chưa nhận lệnh: nhận/từ chối gọi callback với đúng chuyến", async () => {
    const user = userEvent.setup();
    const trip = makeTrip();
    const onAccept = vi.fn();
    const onReject = vi.fn();

    render(<TripCard trip={trip} onAccept={onAccept} onReject={onReject} />);

    await user.click(
      screen.getByRole("button", { name: "Xác nhận nhận chuyến" }),
    );
    await user.click(screen.getByRole("button", { name: "Từ chối chuyến" }));

    expect(onAccept).toHaveBeenCalledWith(trip);
    expect(onReject).toHaveBeenCalledWith(trip);
  });

  it("đang xử lý: nút nhận chuyến khoá và đổi nhãn", () => {
    render(
      <TripCard trip={makeTrip()} busy onAccept={vi.fn()} onReject={vi.fn()} />,
    );

    expect(screen.getByRole("button", { name: "Đang xử lý..." })).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Từ chối chuyến" }),
    ).toBeDisabled();
  });

  it("disabled (đang xử lý chuyến khác): khoá mọi thao tác", () => {
    render(
      <TripCard trip={makeTrip()} disabled onAccept={vi.fn()} onReject={vi.fn()} />,
    );

    expect(
      screen.getByRole("button", { name: "Xác nhận nhận chuyến" }),
    ).toBeDisabled();
  });

  it("đã nhận lệnh: 'Bắt đầu chuẩn bị' gửi PREPARING", async () => {
    const user = userEvent.setup();
    const trip = makeTrip({ status: "da-nhan" });
    const onAssignmentStatus = vi.fn();

    render(<TripCard trip={trip} onAssignmentStatus={onAssignmentStatus} />);
    await user.click(
      screen.getByRole("button", { name: "Bắt đầu chuẩn bị" }),
    );

    expect(onAssignmentStatus).toHaveBeenCalledWith(trip, "PREPARING");
  });

  it("đang chuẩn bị: 'Xác nhận đã có mặt' gửi ARRIVED", async () => {
    const user = userEvent.setup();
    const trip = makeTrip({ status: "chuan-bi" });
    const onAssignmentStatus = vi.fn();

    render(<TripCard trip={trip} onAssignmentStatus={onAssignmentStatus} />);
    await user.click(
      screen.getByRole("button", { name: "Xác nhận đã có mặt" }),
    );

    expect(onAssignmentStatus).toHaveBeenCalledWith(trip, "ARRIVED");
  });

  it("đã có mặt: 'Bắt đầu chuyến' gửi IN_PROGRESS", async () => {
    const user = userEvent.setup();
    const trip = makeTrip({ status: "co-mat" });
    const onTripStatus = vi.fn();

    render(<TripCard trip={trip} onTripStatus={onTripStatus} />);
    await user.click(screen.getByRole("button", { name: "Bắt đầu chuyến" }));

    expect(onTripStatus).toHaveBeenCalledWith(trip, "IN_PROGRESS");
  });

  it("đang chạy: 'Hoàn thành chuyến' gửi COMPLETED", async () => {
    const user = userEvent.setup();
    const trip = makeTrip({ status: "dang-chay" });
    const onTripStatus = vi.fn();

    render(<TripCard trip={trip} onTripStatus={onTripStatus} />);
    await user.click(
      screen.getByRole("button", { name: "Hoàn thành chuyến" }),
    );

    expect(onTripStatus).toHaveBeenCalledWith(trip, "COMPLETED");
  });

  it("không truyền handler: không render khu vực hành động", () => {
    render(<TripCard trip={makeTrip()} />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
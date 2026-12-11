import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { TripSidebar } from "../trip-sidebar";

const SUMMARY = [
  { label: "Mã chuyến", value: "VC-1001" },
  { label: "Tài xế", value: "Nguyễn Văn A" },
];

describe("TripSidebar — tổng quan và hành động chuyến", () => {
  it("hiển thị đầy đủ các dòng tổng quan", () => {
    render(
      <TripSidebar
        summary={SUMMARY}
        status="Đang chạy"
        onReportIncident={vi.fn()}
        onEndTrip={vi.fn()}
        isEnding={false}
      />,
    );

    expect(screen.getByText("Mã chuyến")).toBeInTheDocument();
    expect(screen.getByText("VC-1001")).toBeInTheDocument();
    expect(screen.getByText("Tài xế")).toBeInTheDocument();
  });

  it("bấm 'Báo sự cố' và 'Kết thúc chuyến' gọi đúng handler", async () => {
    const user = userEvent.setup();
    const onReportIncident = vi.fn();
    const onEndTrip = vi.fn();

    render(
      <TripSidebar
        summary={SUMMARY}
        status="Đang chạy"
        onReportIncident={onReportIncident}
        onEndTrip={onEndTrip}
        isEnding={false}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Báo sự cố" }));
    await user.click(screen.getByRole("button", { name: "Kết thúc chuyến" }));

    expect(onReportIncident).toHaveBeenCalledTimes(1);
    expect(onEndTrip).toHaveBeenCalledTimes(1);
  });

  it("chuyến đã hoàn thành: nút kết thúc bị khoá và đổi nhãn", () => {
    render(
      <TripSidebar
        summary={SUMMARY}
        status="Hoàn thành"
        onReportIncident={vi.fn()}
        onEndTrip={vi.fn()}
        isEnding={false}
      />,
    );

    const button = screen.getByRole("button", { name: "Đã kết thúc" });
    expect(button).toBeDisabled();
  });

  it("đang kết thúc: nút bị khoá để tránh gửi lặp", () => {
    render(
      <TripSidebar
        summary={SUMMARY}
        status="Đang chạy"
        onReportIncident={vi.fn()}
        onEndTrip={vi.fn()}
        isEnding
      />,
    );

    expect(
      screen.getByRole("button", { name: "Kết thúc chuyến" }),
    ).toBeDisabled();
  });
});
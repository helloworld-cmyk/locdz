import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { TripDetailPassenger } from "@/types";

import { TripPassengersPanel } from "../trip-passengers-panel";

function makePassenger(
  overrides: Partial<TripDetailPassenger> = {},
): TripDetailPassenger {
  return {
    id: "p1",
    initial: "A",
    name: "Nguyễn Văn A",
    phone: "0912 *** 678",
    phoneRaw: "0912345678",
    picked: false,
    paid: false,
    pickup: "12 Lê Lợi",
    dropoff: "45 Quang Trung",
    ...overrides,
  };
}

describe("TripPassengersPanel — danh sách hành khách", () => {
  it("hiển thị số ghế đã đặt theo tổng ghế", () => {
    render(
      <TripPassengersPanel
        passengers={[makePassenger(), makePassenger({ id: "p2" })]}
        totalSeats={16}
      />,
    );

    expect(screen.getByText("2 / 16 ghế đã đặt")).toBeInTheDocument();
  });

  it("trạng thái đón/thanh toán được hiển thị theo từng khách", () => {
    render(
      <TripPassengersPanel
        passengers={[
          makePassenger(),
          makePassenger({ id: "p2", picked: true, paid: true }),
        ]}
        totalSeats={16}
      />,
    );

    expect(screen.getByText("Chưa đón")).toBeInTheDocument();
    expect(screen.getByText("Chưa TT")).toBeInTheDocument();
    expect(screen.getByText("Đã đón")).toBeInTheDocument();
    expect(screen.getByText("Đã TT")).toBeInTheDocument();
  });

  it("điểm đón/trả hiển thị đúng", () => {
    render(<TripPassengersPanel passengers={[makePassenger()]} totalSeats={16} />);

    expect(screen.getByText(/12 Lê Lợi/)).toBeInTheDocument();
    expect(screen.getByText(/45 Quang Trung/)).toBeInTheDocument();
  });

  it("danh sách rỗng: vẫn hiển thị tiêu đề và 0 ghế", () => {
    render(<TripPassengersPanel passengers={[]} totalSeats={16} />);

    expect(screen.getByRole("heading", { name: "Hành khách" })).toBeInTheDocument();
    expect(screen.getByText("0 / 16 ghế đã đặt")).toBeInTheDocument();
  });

  it("BUG-DRV-06: nút 'Sao chép số điện thoại' phải chép số thật vào clipboard", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });

    render(
      <TripPassengersPanel
        passengers={[makePassenger()]}
        totalSeats={16}
      />,
    );

    await user.click(
      screen.getByRole("button", {
        name: "Sao chép số điện thoại Nguyễn Văn A",
      }),
    );

    expect(writeText).toHaveBeenCalledWith("0912345678");
  });

  it("Sao chép SĐT thiếu số: cảnh báo và không ghi clipboard", async () => {
    const user = userEvent.setup();
    const alertSpy = vi.spyOn(window, "alert").mockImplementation(() => {});
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });

    render(
      <TripPassengersPanel
        passengers={[makePassenger({ phoneRaw: "" })]}
        totalSeats={16}
      />,
    );

    await user.click(
      screen.getByRole("button", {
        name: "Sao chép số điện thoại Nguyễn Văn A",
      }),
    );

    expect(writeText).not.toHaveBeenCalled();
    expect(alertSpy).toHaveBeenCalled();
  });
});
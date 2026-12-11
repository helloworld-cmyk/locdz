import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Passenger, PassengerStatus } from "@/types";

import { PassengersPanel } from "../passengers-panel";

function makePassenger(overrides: Partial<Passenger> = {}): Passenger {
  return {
    id: "ticket-1",
    initial: "A",
    name: "Nguyễn Văn A",
    phoneMasked: "0912 *** 678",
    phone: "0912345678",
    status: "cho-don",
    paid: false,
    amount: 0,
    fareAmount: 250000,
    fare: "250.000 ₫",
    paymentMethod: "Tiền mặt",
    pickup: "12 Lê Lợi",
    dropoff: "45 Quang Trung",
    ...overrides,
  };
}

function setup(passenger: Passenger, overrides: Record<string, unknown> = {}) {
  const handlers = {
    onPickUp: vi.fn(),
    onDropOff: vi.fn(),
    onCollectPayment: vi.fn(),
    isMutating: () => false,
    ...overrides,
  };

  render(
    <PassengersPanel
      passengers={[passenger]}
      vehicle="Ford Transit"
      onPickUp={handlers.onPickUp as (id: string) => void}
      onDropOff={handlers.onDropOff as (id: string) => void}
      onCollectPayment={
        handlers.onCollectPayment as (id: string, amount: number) => void
      }
      isMutating={handlers.isMutating as (action: string) => boolean}
    />,
  );

  return handlers;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("PassengersPanel — vận hành hành khách", () => {
  it("khách chờ đón: bấm 'Đã lên xe' gọi onPickUp với id vé", async () => {
    const user = userEvent.setup();
    const handlers = setup(makePassenger());

    await user.click(screen.getByRole("button", { name: "Đã lên xe" }));

    expect(handlers.onPickUp).toHaveBeenCalledWith("ticket-1");
  });

  it("khách đã lên xe: bấm 'Đã trả khách' gọi onDropOff", async () => {
    const user = userEvent.setup();
    const handlers = setup(makePassenger({ status: "da-don" }));

    await user.click(screen.getByRole("button", { name: "Đã trả khách" }));

    expect(handlers.onDropOff).toHaveBeenCalledWith("ticket-1");
  });

  it.each<[PassengerStatus, string]>([
    ["cho-don", "Chờ đón"],
    ["da-don", "Đã lên xe"],
    ["da-tra", "Hoàn thành"],
  ])("trạng thái %s hiển thị nhãn %s", (status, label) => {
    setup(makePassenger({ status }));
    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it("khách đã trả: không còn nút trả khách/đón khách", () => {
    setup(makePassenger({ status: "da-tra" }));

    expect(screen.queryByRole("button", { name: "Đã lên xe" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Đã trả khách" })).not.toBeInTheDocument();
  });

  it("thu tiền: bấm là gửi luôn theo giá vé, không hỏi nhập số", async () => {
    const user = userEvent.setup();
    const prompt = vi.spyOn(window, "prompt");
    const handlers = setup(makePassenger());

    await user.click(screen.getByRole("button", { name: "Thu tiền" }));

    expect(prompt).not.toHaveBeenCalled();
    expect(handlers.onCollectPayment).toHaveBeenCalledWith("ticket-1", 250000);
  });

  it("thu tiền: giá vé bằng 0 thì không thu", async () => {
    const user = userEvent.setup();
    const handlers = setup(makePassenger({ fareAmount: 0 }));

    await user.click(screen.getByRole("button", { name: "Thu tiền" }));

    expect(handlers.onCollectPayment).not.toHaveBeenCalled();
  });

  it("thu tiền: giá vé âm thì không thu", async () => {
    const user = userEvent.setup();
    const handlers = setup(makePassenger({ fareAmount: -50000 }));

    await user.click(screen.getByRole("button", { name: "Thu tiền" }));

    expect(handlers.onCollectPayment).not.toHaveBeenCalled();
  });

  it("đã trả tiền: hiện trạng thái thay cho nút thu tiền", () => {
    setup(makePassenger({ paid: true }));

    expect(screen.queryByRole("button", { name: "Thu tiền" })).not.toBeInTheDocument();
    const paid = screen.getByRole("button", { name: "Đã trả tiền" });
    expect(paid).toHaveAttribute("aria-pressed", "true");
  });

  it("đang xử lý đón: nút 'Đã lên xe' bị khoá", () => {
    setup(makePassenger(), {
      isMutating: (action: string) => action === "pickup-ticket-1",
    });

    expect(screen.getByRole("button", { name: "Đã lên xe" })).toBeDisabled();
  });

  it("hiển thị tiền vé, hình thức thanh toán và số khách", () => {
    setup(makePassenger());

    expect(screen.getByText("250.000 ₫")).toBeInTheDocument();
    expect(screen.getByText(/Tiền mặt/)).toBeInTheDocument();
    expect(screen.getByText(/1 khách · Ford Transit/)).toBeInTheDocument();
  });

  it("BUG-DRV-06: nút 'Copy SĐT' phải chép số điện thoại vào clipboard", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });

    setup(makePassenger());

    await user.click(screen.getByRole("button", { name: "Copy SĐT" }));

    expect(writeText).toHaveBeenCalledWith("0912345678");
  });

  it("Copy SĐT thành công: có phản hồi 'Đã copy' (không im lặng)", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });

    setup(makePassenger());

    await user.click(screen.getByRole("button", { name: "Copy SĐT" }));

    expect(
      await screen.findByRole("button", { name: "Đã copy" }),
    ).toBeInTheDocument();
  });

  it("Copy SĐT thiếu số: cảnh báo và KHÔNG ghi chuỗi rỗng", async () => {
    const user = userEvent.setup();
    const alertSpy = vi.spyOn(window, "alert").mockImplementation(() => {});
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });

    setup(makePassenger({ phone: "" }));

    await user.click(screen.getByRole("button", { name: "Copy SĐT" }));

    expect(writeText).not.toHaveBeenCalled();
    expect(alertSpy).toHaveBeenCalled();
  });

  it("Copy SĐT lỗi clipboard: báo lỗi thay vì nuốt im lặng", async () => {
    const user = userEvent.setup();
    const alertSpy = vi.spyOn(window, "alert").mockImplementation(() => {});
    const writeText = vi.fn().mockRejectedValue(new Error("blocked"));
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });

    setup(makePassenger());

    await user.click(screen.getByRole("button", { name: "Copy SĐT" }));

    expect(alertSpy).toHaveBeenCalled();
  });

  it("thu tiền: giá vé NaN thì nút bị khoá và không thu", () => {
    setup(makePassenger({ fareAmount: Number.NaN }));

    expect(screen.getByRole("button", { name: "Thu tiền" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Thu tiền" })).toHaveAttribute(
      "title",
      "Giá vé không hợp lệ nên không thu được",
    );
  });
});
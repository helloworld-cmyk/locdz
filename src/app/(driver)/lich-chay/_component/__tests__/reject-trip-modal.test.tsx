import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { Trip } from "@/types";

import { RejectTripModal } from "../reject-trip-modal";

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
  const props = {
    trip: TRIP,
    submitting: false,
    error: null,
    onClose: vi.fn(),
    onConfirm: vi.fn().mockResolvedValue(true),
    ...overrides,
  };

  render(
    <RejectTripModal
      trip={props.trip as Trip}
      submitting={props.submitting as boolean}
      error={props.error as string | null}
      onClose={props.onClose as () => void}
      onConfirm={props.onConfirm as (reason: string) => Promise<boolean>}
    />,
  );

  return props;
}

function backdrop(): HTMLElement {
  const element = document.querySelector('[role="presentation"]');
  if (!(element instanceof HTMLElement)) throw new Error("Thiếu backdrop");
  return element;
}

describe("RejectTripModal — từ chối chuyến", () => {
  it("hiển thị tuyến và giờ của chuyến", () => {
    setup();

    expect(screen.getByRole("heading", { name: "Từ chối chuyến" })).toBeInTheDocument();
    expect(screen.getByText("Hà Nội → Vinh · 08:00")).toBeInTheDocument();
  });

  it("lý do dưới 3 ký tự: nút xác nhận bị khoá", async () => {
    const user = userEvent.setup();
    setup();

    const confirm = screen.getByRole("button", { name: "Xác nhận từ chối" });
    expect(confirm).toBeDisabled();

    await user.type(screen.getByRole("textbox"), "ab");
    expect(confirm).toBeDisabled();

    await user.type(screen.getByRole("textbox"), "c");
    expect(confirm).not.toBeDisabled();
  });

  it("lý do hợp lệ: gửi bản đã trim và đóng khi thành công", async () => {
    const user = userEvent.setup();
    const props = setup();

    await user.type(screen.getByRole("textbox"), "  Xe đang bảo trì  ");
    await user.click(screen.getByRole("button", { name: "Xác nhận từ chối" }));

    await waitFor(() =>
      expect(props.onConfirm).toHaveBeenCalledWith("Xe đang bảo trì"),
    );
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it("gửi thất bại: giữ modal mở để tài xế thử lại", async () => {
    const user = userEvent.setup();
    const props = setup({ onConfirm: vi.fn().mockResolvedValue(false) });

    await user.type(screen.getByRole("textbox"), "Xe hỏng");
    await user.click(screen.getByRole("button", { name: "Xác nhận từ chối" }));

    await waitFor(() => expect(props.onConfirm).toHaveBeenCalled());
    expect(props.onClose).not.toHaveBeenCalled();
  });

  it("hiển thị lỗi từ server và lỗi hợp lệ ưu tiên lỗi validate", () => {
    const { unmount } = render(
      <RejectTripModal
        trip={TRIP}
        submitting={false}
        error="Không gửi được lên máy chủ"
        onClose={vi.fn()}
        onConfirm={vi.fn()}
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Không gửi được lên máy chủ",
    );
    unmount();
  });

  it("form submit khi lý do quá ngắn hiện lỗi validate", () => {
    setup();

    fireEvent.submit(
      screen.getByRole("button", { name: "Xác nhận từ chối" }).closest("form")!,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Vui lòng nhập lý do từ chối",
    );
  });

  it("đang gửi: khoá các nút và đổi nhãn", () => {
    setup({ submitting: true });

    expect(screen.getByRole("textbox")).toBeDisabled();
    expect(screen.getByRole("button", { name: "Đóng" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Giữ chuyến" })).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Đang gửi..." }),
    ).toBeDisabled();
  });

  it("phím Escape đóng modal khi không gửi", async () => {
    const user = userEvent.setup();
    const props = setup();

    await user.keyboard("{Escape}");

    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it("Escape không đóng khi đang gửi", async () => {
    const user = userEvent.setup();
    const props = setup({ submitting: true });

    await user.keyboard("{Escape}");

    expect(props.onClose).not.toHaveBeenCalled();
  });

  it("bấm ra backdrop đóng, bấm trong dialog thì không", async () => {
    const user = userEvent.setup();
    const props = setup();

    await user.click(screen.getByRole("dialog"));
    expect(props.onClose).not.toHaveBeenCalled();

    fireEvent.mouseDown(backdrop());
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });
});
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";

import { ConfirmModal } from "../confirm-modal";

function setup(overrides: Partial<ComponentProps<typeof ConfirmModal>> = {}) {
  const props = {
    open: true,
    onConfirm: vi.fn(),
    onCancel: vi.fn(),
    ...overrides,
  };

  render(<ConfirmModal {...props} />);

  return props;
}

describe("ConfirmModal (điều hành) — hộp thoại xác nhận", () => {
  it("khi đóng: không render dialog", () => {
    setup({ open: false });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("khi mở: hiển thị tiêu đề và mô tả", () => {
    setup({ title: "Kết thúc chuyến", description: "Chắc chắn kết thúc?" });

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Kết thúc chuyến" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Chắc chắn kết thúc?")).toBeInTheDocument();
  });

  it("bấm 'Xác nhận' gọi onConfirm; 'Hủy' gọi onCancel", async () => {
    const user = userEvent.setup();
    const props = setup({ confirmLabel: "Kết thúc chuyến" });

    await user.click(screen.getByRole("button", { name: "Kết thúc chuyến" }));
    await user.click(screen.getByRole("button", { name: "Hủy" }));

    expect(props.onConfirm).toHaveBeenCalledTimes(1);
    expect(props.onCancel).toHaveBeenCalledTimes(1);
  });

  it("nút đóng gọi onCancel", async () => {
    const user = userEvent.setup();
    const props = setup();

    await user.click(screen.getByRole("button", { name: "Đóng" }));

    expect(props.onCancel).toHaveBeenCalledTimes(1);
  });

  it("busy: khoá cả hai nút và đổi nhãn xác nhận", () => {
    setup({ busy: true, confirmLabel: "Kết thúc chuyến" });

    expect(screen.getByRole("button", { name: "Hủy" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Đang xử lý…" })).toBeDisabled();
  });
});

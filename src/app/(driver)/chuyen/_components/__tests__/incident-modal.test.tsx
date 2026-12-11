import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { ComponentProps } from "react";

import { IncidentModal } from "../incident-modal";

function setup(overrides: Partial<ComponentProps<typeof IncidentModal>> = {}) {
  const props = {
    open: true,
    onOpenChange: vi.fn(),
    onSubmit: vi.fn(),
    isSubmitting: false,
    ...overrides,
  };

  render(<IncidentModal {...props} />);

  return props;
}

describe("IncidentModal (chi tiết chuyến) — báo sự cố", () => {
  it("khi đóng: không render dialog", () => {
    setup({ open: false });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("khi mở: hiển thị tiêu đề và hướng dẫn", () => {
    setup();

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Báo sự cố" })).toBeInTheDocument();
    expect(
      screen.getByText(/Chuyến vẫn giữ nguyên — không tự hủy/),
    ).toBeInTheDocument();
  });

  it("chưa chọn loại sự cố: không gửi", async () => {
    const user = userEvent.setup();
    const props = setup();

    await user.type(screen.getByLabelText("Mô tả ngắn"), "Xe nổ lốp");
    await user.click(screen.getByRole("button", { name: "Gửi báo cáo" }));

    expect(props.onSubmit).not.toHaveBeenCalled();
  });

  it("mô tả ngắn hơn 3 ký tự (sau trim): không gửi", async () => {
    const user = userEvent.setup();
    const props = setup();

    await user.selectOptions(
      screen.getByLabelText("Loại sự cố"),
      "VEHICLE_BREAKDOWN",
    );
    await user.type(screen.getByLabelText("Mô tả ngắn"), " ab ");
    await user.click(screen.getByRole("button", { name: "Gửi báo cáo" }));

    expect(props.onSubmit).not.toHaveBeenCalled();
  });

  it("hợp lệ: gửi loại + mô tả đã trim", async () => {
    const user = userEvent.setup();
    const props = setup();

    await user.selectOptions(
      screen.getByLabelText("Loại sự cố"),
      "TRAFFIC",
    );
    await user.type(
      screen.getByLabelText("Mô tả ngắn"),
      "  Tắc đường cao tốc  ",
    );
    await user.click(screen.getByRole("button", { name: "Gửi báo cáo" }));

    expect(props.onSubmit).toHaveBeenCalledWith("TRAFFIC", "Tắc đường cao tốc");
    expect(props.onSubmit).toHaveBeenCalledTimes(1);
  });

  it("đang gửi: nút gửi khoá và đổi nhãn", () => {
    setup({ isSubmitting: true });

    const button = screen.getByRole("button", { name: "Đang gửi…" });
    expect(button).toBeDisabled();
  });

  it("bấm nút đóng hoặc Hủy gọi onOpenChange(false)", async () => {
    const user = userEvent.setup();
    const props = setup();

    await user.click(screen.getByRole("button", { name: "Đóng" }));
    await user.click(screen.getByRole("button", { name: "Hủy" }));

    expect(props.onOpenChange).toHaveBeenCalledTimes(2);
    expect(props.onOpenChange).toHaveBeenNthCalledWith(1, false);
    expect(props.onOpenChange).toHaveBeenNthCalledWith(2, false);
  });

  it("BUG-DRV-07: sau khi gửi, form phải được xoá cả trên UI (select + textarea)", async () => {
    const user = userEvent.setup();
    setup();

    await user.selectOptions(
      screen.getByLabelText("Loại sự cố"),
      "VEHICLE_BREAKDOWN",
    );
    await user.type(screen.getByLabelText("Mô tả ngắn"), "Xe nổ lốp");
    await user.click(screen.getByRole("button", { name: "Gửi báo cáo" }));

    expect(screen.getByLabelText("Loại sự cố")).toHaveValue("");
    expect(screen.getByLabelText("Mô tả ngắn")).toHaveValue("");
  });

  it("bấm Hủy khi đang nhập dở: form được xoá (không giữ draft khi mở lại)", async () => {
    const user = userEvent.setup();
    setup();

    await user.selectOptions(
      screen.getByLabelText("Loại sự cố"),
      "VEHICLE_BREAKDOWN",
    );
    await user.type(screen.getByLabelText("Mô tả ngắn"), "Xe nổ lốp");

    await user.click(screen.getByRole("button", { name: "Hủy" }));

    expect(screen.getByLabelText("Loại sự cố")).toHaveValue("");
    expect(screen.getByLabelText("Mô tả ngắn")).toHaveValue("");
  });
});
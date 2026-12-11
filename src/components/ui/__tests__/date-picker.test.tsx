import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { DatePicker } from "../date-picker";

function dayButton(iso: string): HTMLButtonElement {
  const element = document.querySelector(`[data-date="${iso}"]`);
  if (!(element instanceof HTMLButtonElement)) {
    throw new Error(`Không tìm thấy ngày ${iso}`);
  }
  return element;
}

describe("DatePicker — chọn ngày", () => {
  it("hiển thị giá trị đã chọn theo dd/mm/yyyy", () => {
    render(<DatePicker value="2026-02-15" onChange={vi.fn()} />);

    expect(screen.getByText("15/02/2026")).toBeInTheDocument();
  });

  it("giá trị rỗng hiển thị placeholder", () => {
    render(
      <DatePicker value="" onChange={vi.fn()} placeholder="Chọn ngày chạy" />,
    );

    expect(screen.getByText("Chọn ngày chạy")).toBeInTheDocument();
  });

  it("mở panel và chọn một ngày gọi onChange đúng ISO", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <DatePicker value="2026-02-15" onChange={onChange} ariaLabel="Chọn ngày" />,
    );

    await user.click(screen.getByRole("combobox", { name: "Chọn ngày" }));
    expect(screen.getByRole("dialog", { name: "Chọn ngày" })).toBeInTheDocument();

    await user.click(dayButton("2026-02-20"));
    expect(onChange).toHaveBeenCalledWith("2026-02-20");
  });

  it("ngày ngoài khoảng min/max bị khoá", async () => {
    const user = userEvent.setup();

    render(
      <DatePicker
        value="2026-02-15"
        onChange={vi.fn()}
        min="2026-02-10"
        max="2026-02-20"
        ariaLabel="Chọn ngày"
      />,
    );

    await user.click(screen.getByRole("combobox", { name: "Chọn ngày" }));

    expect(dayButton("2026-02-05")).toBeDisabled();
    expect(dayButton("2026-02-15")).not.toBeDisabled();
    expect(dayButton("2026-02-25")).toBeDisabled();
  });

  it("bấm 'Xóa' trả về chuỗi rỗng", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <DatePicker value="2026-02-15" onChange={onChange} ariaLabel="Chọn ngày" />,
    );

    await user.click(screen.getByRole("combobox", { name: "Chọn ngày" }));
    await user.click(screen.getByRole("button", { name: "Xóa" }));

    expect(onChange).toHaveBeenCalledWith("");
  });

  it("clearable=false ẩn nút Xóa nhưng vẫn có 'Hôm nay'", async () => {
    const user = userEvent.setup();

    render(
      <DatePicker
        value="2026-02-15"
        onChange={vi.fn()}
        clearable={false}
        ariaLabel="Chọn ngày"
      />,
    );

    await user.click(screen.getByRole("combobox", { name: "Chọn ngày" }));

    expect(screen.queryByRole("button", { name: "Xóa" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Hôm nay" })).toBeInTheDocument();
  });

  it("giá trị không hợp lệ coi như chưa chọn", () => {
    render(<DatePicker value="2026-02-30" onChange={vi.fn()} />);

    expect(screen.getByText("Chọn ngày")).toBeInTheDocument();
  });

  it("trigger bị disabled thì không mở panel", async () => {
    const user = userEvent.setup();

    render(
      <DatePicker
        value="2026-02-15"
        onChange={vi.fn()}
        disabled
        ariaLabel="Chọn ngày"
      />,
    );

    const trigger = screen.getByRole("combobox", { name: "Chọn ngày" });
    expect(trigger).toBeDisabled();
    await user.click(trigger);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { ProfileField } from "@/types";

import { ReadonlyFields } from "../readonly-fields";

describe("ReadonlyFields — hiển thị trường chỉ đọc", () => {
  it("render nhãn và giá trị của từng trường", () => {
    const fields: ProfileField[] = [
      { label: "Họ tên", value: "Nguyễn Văn A" },
      { label: "Số điện thoại", value: "0912345678" },
    ];

    render(<ReadonlyFields fields={fields} />);

    expect(screen.getByText("Họ tên")).toBeInTheDocument();
    expect(screen.getByText("Nguyễn Văn A")).toBeInTheDocument();
    expect(screen.getByText("0912345678")).toBeInTheDocument();
  });

  it("trường có badge được render trong pill màu tương ứng", () => {
    const fields: ProfileField[] = [
      { label: "Hạng", value: "B2", badge: "sky" },
      { label: "Trạng thái", value: "Còn hiệu lực", badge: "green" },
    ];

    render(<ReadonlyFields fields={fields} />);

    const sky = screen.getByText("B2");
    const green = screen.getByText("Còn hiệu lực");
    expect(sky.className).toContain("bg-sky-100");
    expect(green.className).toContain("bg-emerald-100");
  });

  it("danh sách rỗng: vẫn render khung dl nhưng không có giá trị", () => {
    const { container } = render(<ReadonlyFields fields={[]} />);

    expect(container.querySelector("dl")).not.toBeNull();
    expect(container.querySelectorAll("dd")).toHaveLength(0);
  });
});
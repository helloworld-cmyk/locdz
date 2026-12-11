import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Icon, type IconName } from "../index";

const NAMES: IconName[] = [
  "calendar",
  "user",
  "arrow-right",
  "check",
  "check-circle",
  "chevron-down",
  "menu",
  "close",
  "car",
  "wallet",
  "pin",
  "map",
  "copy",
  "alert",
  "lock",
  "logout",
  "mail",
  "shield",
  "eye",
  "eye-off",
];

describe("Icon — bộ icon SVG dùng chung", () => {
  it("render đủ 20 icon thành thẻ svg", () => {
    for (const name of NAMES) {
      const { container, unmount } = render(<Icon name={name} />);
      expect(container.querySelector("svg")).not.toBeNull();
      unmount();
    }
  });

  it("truyền className vào svg", () => {
    const { container } = render(<Icon name="wallet" className="h-5 w-5" />);
    expect(container.querySelector("svg")).toHaveClass("h-5", "w-5");
  });
});
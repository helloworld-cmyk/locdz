import { describe, expect, it } from "vitest";

import { splitRouteName } from "../route";

describe("splitRouteName — tách tên tuyến", () => {
  it("tách theo các dấu phân cách có khoảng trắng", () => {
    expect(splitRouteName("Hà Nội - Vinh")).toEqual(["Hà Nội", "Vinh"]);
    expect(splitRouteName("Hà Nội – Vinh")).toEqual(["Hà Nội", "Vinh"]);
    expect(splitRouteName("Hà Nội — Vinh")).toEqual(["Hà Nội", "Vinh"]);
    expect(splitRouteName("Hà Nội → Vinh")).toEqual(["Hà Nội", "Vinh"]);
    expect(splitRouteName("Hà Nội -> Vinh")).toEqual(["Hà Nội", "Vinh"]);
    expect(splitRouteName("Hà Nội đi Vinh")).toEqual(["Hà Nội", "Vinh"]);
    expect(splitRouteName("Hà Nội đến Vinh")).toEqual(["Hà Nội", "Vinh"]);
  });

  it("một vế trả vế còn lại rỗng", () => {
    expect(splitRouteName("Hà Nội")).toEqual(["Hà Nội", ""]);
    expect(splitRouteName("")).toEqual(["", ""]);
  });

  it("nhiều dấu phân cách gom phần còn lại bằng ' - '", () => {
    expect(splitRouteName("Hà Nội đi Vinh đi Thanh Hóa")).toEqual([
      "Hà Nội",
      "Vinh - Thanh Hóa",
    ]);
  });

  it("không tách nhầm từ chứa 'đi'/'đến'", () => {
    expect(splitRouteName("Điện Biên - Vinh")).toEqual([
      "Điện Biên",
      "Vinh",
    ]);
  });

  it("trim khoảng trắng thừa hai đầu", () => {
    expect(splitRouteName("  Hà Nội  -  Vinh  ")).toEqual(["Hà Nội", "Vinh"]);
  });
});
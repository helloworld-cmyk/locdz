import { describe, expect, it } from "vitest";

import { splitRouteName } from "../route";

describe("splitRouteName — biên phân cách", () => {
  it("chấp nhận tab/newline quanh dấu phân cách", () => {
    expect(splitRouteName("Hà Nội\t-\tVinh")).toEqual(["Hà Nội", "Vinh"]);
    expect(splitRouteName("Hà Nội\nđến\nVinh")).toEqual(["Hà Nội", "Vinh"]);
  });

  it("không tách khi thiếu khoảng trắng quanh dấu gạch", () => {
    expect(splitRouteName("Hà Nội-Vinh")).toEqual(["Hà Nội-Vinh", ""]);
    expect(splitRouteName("HN->Vinh")).toEqual(["HN->Vinh", ""]);
  });

  it("không tách nhầm 'đi/đến' khi nằm trong từ", () => {
    expect(splitRouteName("Hà Nội - Điện Biên")).toEqual([
      "Hà Nội",
      "Điện Biên",
    ]);
    expect(splitRouteName("Điện Biên đến Vinh")).toEqual([
      "Điện Biên",
      "Vinh",
    ]);
  });

  it("phân biệt hoa/thường cho từ nối (đi/Đi)", () => {
    expect(splitRouteName("Hà Nội Đi Vinh")).toEqual(["Hà Nội", "Vinh"]);
  });

  it("nhiều dấu phân cách (mũi tên) gom phần còn lại", () => {
    expect(splitRouteName("A → B → C")).toEqual(["A", "B - C"]);
    expect(splitRouteName("A -> B -> C")).toEqual(["A", "B - C"]);
  });

  it("dấu phân cách ở cuối vẫn trả vế đơn (giữ nguyên chuỗi gốc đã trim)", () => {
    expect(splitRouteName("Hà Nội - ")).toEqual(["Hà Nội -", ""]);
    expect(splitRouteName(" - Vinh")).toEqual(["- Vinh", ""]);
  });

  it("chỉ có khoảng trắng trả vế rỗng", () => {
    expect(splitRouteName("   ")).toEqual(["", ""]);
  });

  it("giữ nguyên ký tự có dấu tiếng Việt", () => {
    expect(splitRouteName("Thành phố Hồ Chí Minh - Đà Nẵng")).toEqual([
      "Thành phố Hồ Chí Minh",
      "Đà Nẵng",
    ]);
  });
});

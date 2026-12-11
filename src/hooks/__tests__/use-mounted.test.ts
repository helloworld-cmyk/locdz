import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useMounted } from "../use-mounted";

describe("useMounted", () => {
  it("trả true sau khi mount ở client", () => {
    const { result } = renderHook(() => useMounted());
    expect(result.current).toBe(true);
  });
});

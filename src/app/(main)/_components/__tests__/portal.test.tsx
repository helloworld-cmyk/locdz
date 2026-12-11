import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import Portal from "../portal";

describe("Portal — gắn nội dung vào document.body", () => {
  it("render con vào body, không nằm trong container của component", () => {
    const { container } = render(
      <Portal>
        <p>Nội dung cổng</p>
      </Portal>,
    );

    const content = screen.getByText("Nội dung cổng");
    expect(content).toBeInTheDocument();
    expect(container).not.toContainElement(content);
    expect(document.body).toContainElement(content);
  });
});
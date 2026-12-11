import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { TripDetailAssignment } from "@/types";

import { AssignmentPanel } from "../assignment-panel";

const ASSIGNMENT: TripDetailAssignment = {
  label: "Đã nhận lệnh",
  hint: "Di chuyển tới điểm đón khách đúng giờ.",
  steps: [
    { label: "Nhận lệnh", state: "done" },
    { label: "Chuẩn bị", state: "current" },
    { label: "Có mặt", state: "upcoming" },
  ],
};

function setup(assignmentStatus: string, overrides: Record<string, unknown> = {}) {
  const handlers = {
    onAccept: vi.fn(),
    onPreparing: vi.fn(),
    onArrived: vi.fn(),
    ...overrides,
  };

  render(
    <AssignmentPanel
      assignment={ASSIGNMENT}
      assignmentStatus={assignmentStatus}
      isAccepting={false}
      isPreparing={false}
      isArrived={false}
      {...handlers}
    />,
  );

  return handlers;
}

describe("AssignmentPanel — trạng thái lệnh phân công", () => {
  it("hiển thị nhãn, các bước và gợi ý", () => {
    setup("ASSIGNED");

    expect(screen.getByText("Đã nhận lệnh")).toBeInTheDocument();
    for (const step of ASSIGNMENT.steps) {
      expect(screen.getByText(step.label)).toBeInTheDocument();
    }
    expect(screen.getByText(ASSIGNMENT.hint)).toBeInTheDocument();
  });

  it("ASSIGNED: bấm 'Tôi đã nhận lệnh' gọi onAccept", async () => {
    const user = userEvent.setup();
    const handlers = setup("ASSIGNED");

    await user.click(screen.getByRole("button", { name: "Tôi đã nhận lệnh" }));

    expect(handlers.onAccept).toHaveBeenCalledTimes(1);
    expect(handlers.onPreparing).not.toHaveBeenCalled();
  });

  it("ASSIGNED + đang xử lý: nút bị khoá và đổi nhãn, không gọi callback", async () => {
    const user = userEvent.setup();
    const onAccept = vi.fn();

    render(
      <AssignmentPanel
        assignment={ASSIGNMENT}
        assignmentStatus="ASSIGNED"
        isAccepting
        isPreparing={false}
        isArrived={false}
        onAccept={onAccept}
        onPreparing={vi.fn()}
        onArrived={vi.fn()}
      />,
    );

    const button = screen.getByRole("button", { name: "Đang xử lý..." });
    expect(button).toBeDisabled();

    await user.click(button);
    expect(onAccept).not.toHaveBeenCalled();
  });

  it("ACCEPTED: nút 'Đã chuẩn bị' gọi onPreparing", async () => {
    const user = userEvent.setup();
    const handlers = setup("ACCEPTED");

    await user.click(screen.getByRole("button", { name: "Đã chuẩn bị" }));

    expect(handlers.onPreparing).toHaveBeenCalledTimes(1);
  });

  it("PREPARING: nút 'Đã tới' gọi onArrived", async () => {
    const user = userEvent.setup();
    const handlers = setup("PREPARING");

    await user.click(screen.getByRole("button", { name: "Đã tới" }));

    expect(handlers.onArrived).toHaveBeenCalledTimes(1);
  });

  it.each(["ARRIVED", "IN_PROGRESS", "COMPLETED", "UNKNOWN"])(
    "trạng thái %s không render nút hành động",
    (status) => {
      setup(status);
      expect(screen.queryByRole("button")).not.toBeInTheDocument();
    },
  );
});
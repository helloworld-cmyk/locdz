import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { RequireSession } from "../require-session";

const { mockUseRequireSession } = vi.hoisted(() => ({
  mockUseRequireSession: vi.fn(),
}));

vi.mock("@/hooks/use-require-session", () => ({
  useRequireSession: mockUseRequireSession,
}));

const USER = { id: "u1", name: "Nguyễn Văn Tài" };

function mockState(overrides: Record<string, unknown>) {
  mockUseRequireSession.mockReturnValue({
    hydrated: true,
    user: USER,
    access: {
      me: null,
      denial: null,
      retry: vi.fn(),
      status: "ready",
    },
    ...overrides,
  });
}

function renderGuarded() {
  return render(
    <RequireSession>
      <p>Nội dung được bảo vệ</p>
    </RequireSession>,
  );
}

describe("RequireSession — cổng kiểm tra phiên", () => {
  beforeEach(() => {
    mockUseRequireSession.mockReset();
  });

  it("chưa hydrate: hiện màn tải, không render nội dung", () => {
    mockState({ hydrated: false, user: null });

    renderGuarded();

    expect(screen.getByText("Đang tải phiên đăng nhập...")).toBeInTheDocument();
    expect(screen.queryByText("Nội dung được bảo vệ")).not.toBeInTheDocument();
  });

  it("không có user: không render gì (hook tự điều hướng)", () => {
    mockState({ user: null });

    const { container } = renderGuarded();

    expect(container).toBeEmptyDOMElement();
  });

  it("đang kiểm tra quyền: hiện màn tải", () => {
    mockState({ access: { status: "loading", me: null, denial: null, retry: vi.fn() } });

    renderGuarded();

    expect(screen.getByText("Đang tải phiên đăng nhập...")).toBeInTheDocument();
    expect(screen.queryByText("Nội dung được bảo vệ")).not.toBeInTheDocument();
  });

  it("bị từ chối: hiện AccessDenied với lý do", () => {
    mockState({
      access: {
        status: "denied",
        me: null,
        denial: { reason: "no-driver", message: "Tài khoản không phải tài xế." },
        retry: vi.fn(),
      },
    });

    renderGuarded();

    expect(
      screen.getByRole("heading", { name: "Không có quyền truy cập" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Tài khoản không phải tài xế.")).toBeInTheDocument();
    expect(screen.queryByText("Nội dung được bảo vệ")).not.toBeInTheDocument();
  });

  it("lỗi kiểm tra quyền: hiện thử lại và gọi access.retry", async () => {
    const user = userEvent.setup();
    const retry = vi.fn();
    mockState({
      access: { status: "error", me: null, denial: null, retry },
    });

    renderGuarded();

    expect(
      screen.getByRole("heading", {
        name: "Không kiểm tra được quyền truy cập",
      }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Thử lại" }));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it("hợp lệ: render nội dung con", () => {
    mockState({});

    renderGuarded();

    expect(screen.getByText("Nội dung được bảo vệ")).toBeInTheDocument();
  });
});
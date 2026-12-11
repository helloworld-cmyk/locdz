import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";

import { API_BASE_URL } from "@/api/client/base";
import { useSessionStore } from "@/global-states/session-store";
import { LOGIN_PATH } from "@/lib/auth/paths";
import { AccessDenied } from "../access-denied";
import { replace, refresh } from "@/test/mocks/next-navigation";
import { server } from "@/test/msw/server";

describe("AccessDenied — màn chặn truy cập", () => {
  beforeEach(() => {
    replace.mockReset();
    refresh.mockReset();
    useSessionStore.setState({ user: { name: "Tài xế" }, hydrated: true });
    server.use(
      http.post(`${API_BASE_URL}/auth/logout`, () =>
        HttpResponse.json({ code: 0, message: "OK", wsResponse: null }),
      ),
    );
  });

  it("hiển thị tiêu đề/mô tả và gọi onRetry khi có", async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();

    render(
      <AccessDenied
        title="Không có quyền"
        description="Không phải tài xế"
        onRetry={onRetry}
      />,
    );

    expect(screen.getByRole("heading", { name: "Không có quyền" })).toBeInTheDocument();
    expect(screen.getByText("Không phải tài xế")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Thử lại" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("đăng xuất: xoá phiên và về trang đăng nhập", async () => {
    const user = userEvent.setup();
    render(<AccessDenied title="T" description="D" />);

    await user.click(screen.getByRole("button", { name: "Đăng xuất" }));

    await waitFor(() => expect(useSessionStore.getState().user).toBeNull());
    expect(replace).toHaveBeenCalledWith(LOGIN_PATH);
    expect(refresh).toHaveBeenCalled();
  });
});
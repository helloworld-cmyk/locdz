import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { delay, http, HttpResponse } from "msw";

import { API_BASE_URL } from "@/api/client/base";
import { useSessionStore } from "@/global-states/session-store";
import { replace, refresh } from "@/test/mocks/next-navigation";
import { envelope } from "@/test/fixtures/backend-trip";
import { server } from "@/test/msw/server";

import { LogoutButton } from "../logout-button";

describe("LogoutButton — nút đăng xuất", () => {
  beforeEach(() => {
    replace.mockReset();
    refresh.mockReset();
    useSessionStore.setState({ user: { name: "Tài xế" }, hydrated: true });
  });

  it("đang đăng xuất: hiện nhãn chờ, khoá nút rồi điều hướng về trang đăng nhập", async () => {
    const user = userEvent.setup();
    server.use(
      http.post(`${API_BASE_URL}/auth/logout`, async () => {
        await delay(30);
        return HttpResponse.json(envelope(null));
      }),
    );

    render(<LogoutButton />);
    await user.click(
      screen.getByRole("button", { name: "Đăng xuất khỏi thiết bị này" }),
    );

    const busy = screen.getByRole("button", { name: "Đang đăng xuất..." });
    expect(busy).toBeDisabled();

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/dang-nhap"));
    expect(refresh).toHaveBeenCalled();
    expect(useSessionStore.getState().user).toBeNull();
  });

  it("API đăng xuất lỗi mạng vẫn xoá phiên và điều hướng", async () => {
    const user = userEvent.setup();
    server.use(
      http.post(`${API_BASE_URL}/auth/logout`, () => HttpResponse.error()),
    );

    render(<LogoutButton />);
    await user.click(
      screen.getByRole("button", { name: "Đăng xuất khỏi thiết bị này" }),
    );

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/dang-nhap"));
    expect(useSessionStore.getState().user).toBeNull();
  });
});
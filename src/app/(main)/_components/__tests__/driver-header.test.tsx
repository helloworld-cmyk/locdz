import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import type { AnchorHTMLAttributes, ReactNode } from "react";

import { API_BASE_URL } from "@/api/client/base";
import { useSessionStore } from "@/global-states/session-store";
import { envelope } from "@/test/fixtures/backend-trip";
import { replace, refresh } from "@/test/mocks/next-navigation";
import { server } from "@/test/msw/server";

import { DriverHeader } from "../driver-header";

vi.mock("next/image", () => ({
  default: () => <span data-testid="next-image" />,
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: ReactNode;
  } & AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

describe("DriverHeader — header khu tài xế", () => {
  beforeEach(() => {
    replace.mockReset();
    refresh.mockReset();
    useSessionStore.setState({ user: null, hydrated: true });
    server.use(
      http.post(`${API_BASE_URL}/auth/logout`, () =>
        HttpResponse.json(envelope(null)),
      ),
    );
  });

  it("không có phiên: hiển thị tên mặc định 'Tài xế'", () => {
    render(<DriverHeader />);

    const profile = screen.getByRole("link", { name: "Hồ sơ Tài xế" });
    expect(within(profile).getAllByText("Tài xế")).toHaveLength(2);
    expect(within(profile).getByText("T")).toBeInTheDocument();
  });

  it("có phiên: hiển thị tên và chữ cái đầu của tài xế", () => {
    useSessionStore.setState({
      user: { name: "nguyễn văn a" },
      hydrated: true,
    });

    render(<DriverHeader />);

    const profile = screen.getByRole("link", { name: "Hồ sơ nguyễn văn a" });
    expect(within(profile).getByText("nguyễn văn a")).toBeInTheDocument();
    expect(within(profile).getByText("N")).toBeInTheDocument();
  });

  it("đánh dấu mục đang xem theo pathname", () => {
    render(<DriverHeader />);

    expect(
      screen.getByRole("link", { name: /Tổng quan/ }),
    ).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Hồ sơ" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("mở/đóng menu di động bằng nút hamburger", async () => {
    const user = userEvent.setup();
    render(<DriverHeader />);

    const toggle = screen.getByRole("button", { name: "Mở menu" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");

    await user.click(toggle);

    expect(
      screen.getByRole("button", { name: "Đóng menu" }),
    ).toHaveAttribute("aria-expanded", "true");
    expect(
      screen.getByRole("navigation", { name: "Điều hướng tài xế trên di động" }),
    ).toBeInTheDocument();
  });

  it("bấm link trong menu di động thì đóng menu", async () => {
    const user = userEvent.setup();
    render(<DriverHeader />);

    await user.click(screen.getByRole("button", { name: "Mở menu" }));
    const mobileNav = screen.getByRole("navigation", {
      name: "Điều hướng tài xế trên di động",
    });

    await user.click(within(mobileNav).getByRole("link", { name: "Hồ sơ" }));

    expect(
      screen.queryByRole("navigation", {
        name: "Điều hướng tài xế trên di động",
      }),
    ).not.toBeInTheDocument();
  });

  it("phím Escape đóng menu", async () => {
    const user = userEvent.setup();
    render(<DriverHeader />);

    await user.click(screen.getByRole("button", { name: "Mở menu" }));
    await user.keyboard("{Escape}");

    expect(
      screen.queryByRole("navigation", {
        name: "Điều hướng tài xế trên di động",
      }),
    ).not.toBeInTheDocument();
  });

  it("click ra ngoài header đóng menu", async () => {
    const user = userEvent.setup();
    render(<DriverHeader />);

    await user.click(screen.getByRole("button", { name: "Mở menu" }));
    fireEvent.click(document.body);

    expect(
      screen.queryByRole("navigation", {
        name: "Điều hướng tài xế trên di động",
      }),
    ).not.toBeInTheDocument();
  });

  it("đăng xuất: gọi API, xoá phiên và về trang đăng nhập", async () => {
    const user = userEvent.setup();
    useSessionStore.setState({ user: { name: "Tài xế" }, hydrated: true });

    render(<DriverHeader />);
    await user.click(
      screen.getByRole("button", { name: "Đăng xuất khỏi thiết bị này" }),
    );

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/dang-nhap"));
    expect(refresh).toHaveBeenCalled();
    expect(useSessionStore.getState().user).toBeNull();
  });
});
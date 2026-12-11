import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { http, HttpResponse } from "msw";

import { API_BASE_URL } from "@/api/client/base";
import { useSessionStore } from "@/global-states/session-store";
import { envelope, makeTokens } from "@/test/fixtures/backend-trip";
import { makeMe } from "@/test/fixtures/me";
import { refresh, replace } from "@/test/mocks/next-navigation";
import { server } from "@/test/msw/server";

import { LoginForm } from "../login-form";

async function fillCredentials(
  user: ReturnType<typeof userEvent.setup>,
  identifier: string,
  password: string,
) {
  render(<LoginForm />);
  const identifierField = screen.getByLabelText("Số điện thoại hoặc email");
  const passwordField = screen.getByLabelText("Mật khẩu");

  if (identifier) await user.type(identifierField, identifier);
  if (password) await user.type(passwordField, password);

  return { identifier: identifierField, password: passwordField };
}

describe("LoginForm — đăng nhập tài xế", () => {
  beforeEach(() => {
    replace.mockReset();
    refresh.mockReset();
    useSessionStore.setState({ user: null, hydrated: true });
  });

  it("gửi form rỗng: báo lỗi và đánh dấu cả hai trường", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);

    await user.click(screen.getByRole("button", { name: "Đăng nhập" }));

    expect(screen.getByRole("status")).toHaveTextContent(
      "Vui lòng nhập đầy đủ tài khoản và mật khẩu.",
    );
    expect(screen.getByLabelText("Số điện thoại hoặc email")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(screen.getByLabelText("Mật khẩu")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });

  it("chỉ nhập khoảng trắng ở tài khoản: vẫn báo lỗi tài khoản", async () => {
    const user = userEvent.setup();
    const fields = await fillCredentials(user, "   ", "secret");

    await user.click(screen.getByRole("button", { name: "Đăng nhập" }));

    expect(fields.identifier).toHaveAttribute("aria-invalid", "true");
    expect(fields.password).toHaveAttribute("aria-invalid", "false");
    expect(screen.getByRole("status")).toHaveTextContent(
      "Vui lòng nhập đầy đủ tài khoản và mật khẩu.",
    );
  });

  it("nút hiện/ẩn mật khẩu đổi kiểu input và nhãn", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);

    const password = screen.getByLabelText("Mật khẩu");
    expect(password).toHaveAttribute("type", "password");

    await user.click(screen.getByRole("button", { name: "Hiện mật khẩu" }));
    expect(password).toHaveAttribute("type", "text");
    expect(
      screen.getByRole("button", { name: "Ẩn mật khẩu" }),
    ).toBeInTheDocument();
  });

  it("checkbox 'Ghi nhớ đăng nhập' bật/tắt được", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);

    const remember = screen.getByRole("checkbox", {
      name: "Ghi nhớ đăng nhập",
    });
    expect(remember).not.toBeChecked();

    await user.click(remember);
    expect(remember).toBeChecked();

    await user.click(remember);
    expect(remember).not.toBeChecked();
  });

  it("đăng nhập thất bại: hiện message từ server và mở khoá nút", async () => {
    const user = userEvent.setup();
    server.use(
      http.post(`${API_BASE_URL}/auth/login`, () =>
        HttpResponse.json({
          code: 1001,
          message: "Sai số điện thoại hoặc mật khẩu",
          wsResponse: null,
        }),
      ),
    );
    await fillCredentials(user, "0912345678", "sai-mat-khau");

    await user.click(screen.getByRole("button", { name: "Đăng nhập" }));

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "Sai số điện thoại hoặc mật khẩu",
      ),
    );
    expect(screen.getByRole("button", { name: "Đăng nhập" })).not.toBeDisabled();
    expect(replace).not.toHaveBeenCalled();
  });

  it("lỗi mạng: hiện thông báo kết nối", async () => {
    const user = userEvent.setup();
    server.use(
      http.post(`${API_BASE_URL}/auth/login`, () => HttpResponse.error()),
    );
    await fillCredentials(user, "0912345678", "secret");

    await user.click(screen.getByRole("button", { name: "Đăng nhập" }));

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "Không kết nối được máy chủ. Vui lòng kiểm tra mạng và thử lại.",
      ),
    );
  });

  it("đăng nhập thành công: báo thành công và điều hướng về trang chủ", async () => {
    const user = userEvent.setup();
    server.use(
      http.post(`${API_BASE_URL}/auth/login`, () =>
        HttpResponse.json(envelope(makeTokens())),
      ),
      http.get(`${API_BASE_URL}/me`, () =>
        HttpResponse.json(envelope(makeMe())),
      ),
    );
    await fillCredentials(user, "0912345678", "secret");

    await user.click(screen.getByRole("button", { name: "Đăng nhập" }));

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "Đăng nhập thành công, đang chuyển hướng...",
      ),
    );
    expect(replace).toHaveBeenCalledWith("/");
    expect(refresh).toHaveBeenCalled();
    expect(useSessionStore.getState().user?.name).toBe("Nguyễn Văn Tài");
  });

  it("đang gửi: nút bị khoá và hiện trạng thái đang xác thực", async () => {
    const user = userEvent.setup();
    server.use(
      http.post(`${API_BASE_URL}/auth/login`, async () => {
        await new Promise((resolve) => setTimeout(resolve, 40));
        return HttpResponse.json(envelope(makeTokens()));
      }),
      http.get(`${API_BASE_URL}/me`, () =>
        HttpResponse.json(envelope(makeMe())),
      ),
    );
    await fillCredentials(user, "0912345678", "secret");

    await user.click(screen.getByRole("button", { name: "Đăng nhập" }));

    expect(screen.getByRole("button", { name: "Đang xử lý..." })).toBeDisabled();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Đang xác thực tài khoản...",
    );

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/"));
  });
});
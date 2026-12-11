"use client";

import { Icon } from "@/components/ui/icon";
import { useAccessDenied } from "@/hooks/use-access-denied";

type AccessDeniedProps = {
  title: string;
  description: string;
  /** Hiện nút thử lại khi lỗi tải /me (network/backend). */
  onRetry?: () => void;
};

/* Màn thông báo khi phiên hợp lệ nhưng không có quyền vào ứng dụng tài xế. */
export function AccessDenied({
  title,
  description,
  onRetry,
}: AccessDeniedProps) {
  const { loading, handleLogout } = useAccessDenied();

  return (
    <main
      id="main"
      className="flex min-h-dvh items-center justify-center bg-canvas px-4 py-10"
    >
      <section
        aria-labelledby="access-denied"
        className="w-full max-w-[520px] rounded-[20px] border border-line bg-surface p-[clamp(26px,3.4vw,38px)] text-center shadow-md"
      >
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-red-50 text-red-600">
          <Icon name="lock" className="h-7 w-7" />
        </span>

        <h1
          id="access-denied"
          className="mt-5 font-heading text-[clamp(1.5rem,2.6vw,1.9rem)] font-extrabold leading-tight tracking-[-0.03em] text-ink"
        >
          {title}
        </h1>
        <p className="mt-3 text-[14.5px] leading-[1.65] text-slate-600">
          {description}
        </p>

        <div className="mt-6 flex flex-col gap-3">
          <button
            type="button"
            onClick={handleLogout}
            disabled={loading}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-[13px] bg-sky-700 px-6 font-heading text-[15px] font-extrabold text-white transition-colors hover:bg-sky-800 disabled:opacity-70"
          >
            <Icon name="logout" className="h-[18px] w-[18px]" />
            {loading ? "Đang đăng xuất..." : "Đăng xuất"}
          </button>

          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex min-h-11 items-center justify-center text-[13.5px] font-semibold text-slate-600 transition-colors hover:text-sky-700"
            >
              Thử lại
            </button>
          )}
        </div>
      </section>
    </main>
  );
}
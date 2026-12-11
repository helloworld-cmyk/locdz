const TIME_ZONE = "Asia/Ho_Chi_Minh";

const timeFormatter = new Intl.DateTimeFormat("vi-VN", {
  timeZone: TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

/*
 * Cùng múi giờ cố định với `timeFormatter` để nhãn giờ/ngày không lệch khi máy
 * chạy ở timezone khác (bug: formatLocalTime/formatInspection trước dùng TZ máy).
 */
const localTimeFormatter = new Intl.DateTimeFormat("vi-VN", {
  timeZone: TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

/* Tách phần năm/tháng/ngày theo TZ cố định (dùng so sánh "hôm nay"). */
const datePartsFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const dayMonthFormatter = new Intl.DateTimeFormat("vi-VN", {
  timeZone: TIME_ZONE,
  day: "2-digit",
  month: "2-digit",
});

const moneyFormatter = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 0,
});

const currencyFormatter = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 0,
});

export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 0) return "***";
  if (digits.length < 7) {
    const head = digits.slice(0, 1);
    const tail = digits.length > 1 ? digits.slice(-1) : "";
    return tail ? `${head}***${tail}` : `${head}***`;
  }
  const head = digits.slice(0, 4);
  const tail = digits.slice(-3);
  return `${head} *** ${tail}`;
}

export function formatMoney(amount: number | null | undefined): string {
  /* Chặn NaN/Infinity/null → "—" thay vì "NaN ₫"/"∞ ₫" (bug: formatMoney không chặn). */
  if (amount == null || !Number.isFinite(amount)) return "—";

  return moneyFormatter.format(amount);
}

export function formatCurrency(amount: number | null | undefined): string {
  if (amount == null || !Number.isFinite(amount)) return "—";

  return currencyFormatter.format(amount);
}

export function formatTime(iso: string | undefined): string {
  if (!iso) return "--:--";
  try {
    return timeFormatter.format(new Date(iso));
  } catch {
    return "--:--";
  }
}

export function formatLocalTime(iso: string | undefined): string {
  if (!iso) return "--:--";

  const date = new Date(iso);

  if (Number.isNaN(date.getTime())) return "--:--";

  return localTimeFormatter.format(date);
}

export function formatWhen(iso: string | undefined): string {
  if (!iso) return "—";

  const date = new Date(iso);

  if (Number.isNaN(date.getTime())) return "—";

  /* So sánh "hôm nay" theo TZ cố định HCM, không theo TZ máy. */
  const isToday =
    datePartsFormatter.format(date) === datePartsFormatter.format(new Date());
  const dayLabel = isToday ? "Hôm nay" : dayMonthFormatter.format(date);

  return `${dayLabel} · ${formatLocalTime(iso)}`;
}

export function formatDuration(minutes: number | null | undefined): string {
  if (minutes == null || !Number.isFinite(minutes) || minutes <= 0) return "—";

  const total = Math.round(minutes);
  const hours = Math.floor(total / 60);
  const mins = total % 60;

  if (hours > 0 && mins > 0) return `${hours} giờ ${mins} phút`;
  if (hours > 0) return `${hours} giờ`;

  return `${mins} phút`;
}

export function formatDistance(km: number | null | undefined): string {
  if (km == null || !Number.isFinite(km) || km < 0) return "—";

  return `${km.toLocaleString("vi-VN", { maximumFractionDigits: 1 })} km`;
}

export function formatInspection(iso: string | null | undefined): string {
  if (!iso) return "";

  const date = new Date(iso);

  if (Number.isNaN(date.getTime())) return "";

  /* Lấy tháng/năm theo TZ cố định thay vì TZ máy (tránh lệch nhãn đăng kiểm). */
  const parts = datePartsFormatter.formatToParts(date);
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;

  if (!year || !month) return "";

  return `Đăng kiểm ${month}/${year}`;
}

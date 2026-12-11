# Bug report — Vi Vu Việt Tài xế (nmcnpm-taixe/locdz)

Chạy `npm run test`: **260/260 case pass** (38 file), trong đó **5 case `it.fails`**
khoá các bug bên dưới (test viết theo hợp đồng đúng nên đang đỏ; sửa code xong thì
đổi `it.fails` → `it`).

Quy trình theo `TESTS-AGENTS.MD` §0.2: đọc code → kết luận **code sai** → giữ
test làm bằng chứng + regression, không sửa code trong task test.

---

## BUG-DRV-01 — `maskPhone` trả nguyên SĐT khi ngắn hơn 7 chữ số (rò rỉ PII)

- **Mức**: Cao (rò rỉ dữ liệu cá nhân của hành khách).
- **Vị trí**: `src/utils/format.ts:28-35`
  (`if (digits.length < 7) return phone;`).
- **Mô tả**: với số < 7 chữ số (hoặc chuỗi không có chữ số), hàm trả **nguyên
  bản gốc** thay vì che. SĐT hành khách là PII (`TESTS-AGENTS.MD` §11).
- **Input**: `maskPhone("123456")`, `maskPhone("abc")`.
- **Thực tế**: `"123456"`, `"abc"`.
- **Mong đợi**: không bao giờ trả nguyên bản; luôn che (hoặc `"***"`).
- **Test**: `src/utils/__tests__/format.test.ts` → `it.fails("BUG-DRV-01 ...")`.
- **Hướng sửa gợi ý**: với đầu vào ngắn vẫn che phần giữa (ví dụ chỉ giữ tối đa
  1–2 ký tự đầu/cuối) hoặc trả `"—"`/`"***"` khi không đủ để che.

---

## BUG-DRV-02 — "Tiền mặt dự kiến" tính sai (cộng tiền đã thu thay vì giá vé)

- **Mức**: Cao (sai số tiền tài xế phải thu).
- **Vị trí**: `src/lib/driver/operate.ts`: `amount: collectedAmount` (trong
  `mappedPassengers`) và `const totalFare = mappedPassengers.reduce((s,p)=>s+p.amount,0)`
  (dòng ~106), dùng cho `summary "Tiền mặt dự kiến"` (dòng ~136).
- **Mô tả**: `amount` lấy `collectedAmount` (tiền **đã** thu). "Tiền mặt dự kiến"
  đáng ra phải cộng `fareAmount` (giá vé). Khi chưa thu được đồng nào,
  `collectedAmount = 0` ⇒ dự kiến sai thành `0đ`.
- **Input**: chuyến 2 khách, mỗi khách `fareAmount = 250000`, `collectedAmount = null`.
- **Thực tế**: `summary["Tiền mặt dự kiến"].value = "0 ₫"`.
- **Mong đợi**: `"500.000 ₫"`.
- **Test**: `src/lib/driver/__tests__/operate.test.ts` →
  `it.fails("BUG-DRV-02 ...")`.
- **Hướng sửa gợi ý**: cộng `fareAmount` cho tổng dự kiến (giữ `collectedAmount`
  riêng cho "Đã thu"), hoặc lưu cả `fare` số và `amount` số trong `Passenger`.

---

## BUG-DRV-03 — Chuyến `TERMINATED` bị hiển thị như "sắp tới"

- **Mức**: Trung bình (hiển thị sai trạng thái chuyến đã kết thúc sớm).
- **Vị trí**: `src/app/(driver)/_utils/schedule.ts:109` (`mapTripStatus`) — công
  `switch (tripStatus)` chỉ xử lý `IN_PROGRESS/COMPLETED/CANCELLED`, không có
  nhánh `TERMINATED`, nên rơi xuống suy từ `assignmentStatus` (`ACCEPTED` →
  `"da-nhan"`).
- **Input**: `mapTripStatus("TERMINATED", "ACCEPTED")`.
- **Thực tế**: `"da-nhan"` (coi như chuyến sắp tới, tài xế vừa nhận lệnh).
- **Mong đợi**: trạng thái kết thúc (`"da-huy"`/`"hoan-thanh"`), **không** phải
  `"da-nhan"`. `assignmentFromStatus` cũng nên xử lý `driverTripStatus === "TERMINATED"`.
- **Test**: `src/app/(driver)/_utils/__tests__/schedule.test.ts` →
  `it.fails("BUG-DRV-03 ...")`.
- **Hướng sửa gợi ý**: thêm `case "TERMINATED": return "da-huy";` (hoặc trạng thái
  riêng) trong `mapTripStatus` và nhánh tương ứng ở `assignmentFromStatus`.

---

## Ghi nhận thêm (rủi ro thấp, chưa coi là bug)

- `formatMoney(NaN)`/`formatMoney(Infinity)` không chặn → `"NaN ₫"`/`"∞ ₫"`
  (`formatCurrency` mới chặn). Caller hiện luôn truyền `Number(...)`.
- `formatTime` dùng TZ cố định `Asia/Ho_Chi_Minh` nhưng `formatLocalTime` dùng
  TZ máy → nhãn có thể lệch nếu máy chạy TZ khác (chỉ lộ khi không pin TZ).
- `global-states/session-store.ts` không theo dõi `expiresIn` → phiên có thể
  "sống" khi access token đã hết hạn (đã ghi nhận trong TESTS-AGENTS §6);
  `RequireSession` không kiểm tra hạn mà dựa vào interceptor refresh khi gặp 401.
- `useLogin` (`src/app/dang-nhap/_hooks/use-login.ts`) không tự chặn double-submit
  ở tầng hook (dựa vào nút disabled ở component) — nên thêm guard nếu nút có thể
  bị double-trigger.
- `session-store.login` chỉ ghi `refreshToken` khi có giá trị ⇒ token refresh cũ
  có thể còn lại nếu backend không trả refresh token mới (đã có test ghi nhận
  hành vi hiện tại).

---

## BUG-DRV-04 — `safeRedirectPath` bị open-redirect qua ký tự điều khiển nhúng (LF/TAB/CR)

- **Mức**: Cao (open-redirect → đưa người dùng sang tên miền ngoài).
- **Vị trí**: `src/lib/auth/paths.ts:6-18` — `value.trim()` chỉ cắt khoảng
  trắng hai ĐẦU, không loại ký tự điều khiển nằm giữa; các chốt chặn chỉ so
  `startsWith("//")` / `startsWith("/\\")`.
- **Mô tả**: Browser (URL parser) loại bỏ toàn bộ LF/TAB/CR khỏi URL trước khi
  phân giải. Chuỗi `"/\n/evil.com"` (sau khi bỏ `\n`) trở thành `"//evil.com"`
  (protocol-relative) ⇒ resolve ra `https://evil.com/`. Hàm hiện **trả nguyên
  chuỗi** vì nó bắt đầu bằng `/` nhưng không phải `//`/`/\`.
- **Input**: `safeRedirectPath("/\n/evil.com")` (tương tự `"\t"`, `"\r"`).
- **Thực tế**: trả `"/\n/evil.com"` → `new URL("/\n/evil.com", base)` =
  `https://evil.com/`.
- **Mong đợi**: `null` (fallback) — phải chặn.
- **Đường khai thác**: `useLogin` lấy `next` từ query rồi `router.replace`:
  `?next=/%0A/evil.com` → `URLSearchParams` giải mã `%0A` thành `\n` → lọt qua.
- **Test**: `src/lib/auth/__tests__/paths-open-redirect.test.ts` →
  `it.fails("BUG-DRV-04 ...")`.
- **Hướng sửa gợi ý**: từ chối ký tự điều khiển (`[\x00-\x1F\x7F]`), hoặc
  chuẩn hoá `new URL(path, origin)` rồi kiểm tra `url.origin === origin` /
  `url.pathname` bắt đầu bằng `/` nhưng không phải `//`.

---

## BUG-DRV-05 — `normalizeTripDetail` không kẹp dưới `passengerCapacity`/`passengerCount`

- **Mức**: Thấp–Trung bình (hiển thị "Ghế trống" bất khả thi với dữ liệu xấu).
- **Vị trí**: `src/lib/driver/trips.ts:174-175` —
  `const totalSeats = vehicle.passengerCapacity ?? 16;`
  `const availableSeats = Math.max(0, totalSeats - passengerCount);`
  (`Math.max(0, ...)` chỉ chặn cận DƯỚI của `availableSeats`, không chặn
  `passengerCount` âm / `passengerCapacity` âm).
- **Mô tả**: `passengerCount = -3`, `passengerCapacity = 10` ⇒
  `availableSeats = 13 > totalSeats = 10` ⇒ stats hiển thị `"13 / 10"`.
  `passengerCapacity = -5` ⇒ `totalSeats = -5` ⇒ `"0 / -5"`.
- **Input**: `normalizeTripDetail({ vehicle: { passengerCapacity: 10 },
  passengerCount: -3 })`.
- **Thực tế**: "Ghế trống" = `"13 / 10"` (và `totalSeats` âm khi capacity âm).
- **Mong đợi**: `0 ≤ availableSeats ≤ totalSeats` và `totalSeats ≥ 0` (hoặc
  fallback `16` khi capacity không hợp lệ).
- **Test**: `src/lib/driver/__tests__/trips-boundaries.test.ts` →
  `it.fails("BUG-DRV-05 ...")`.
- **Hướng sửa gợi ý**: `const totalSeats = Number.isFinite(cap) && cap > 0 ?
  cap : 16;` và `const used = Math.min(Math.max(passengerCount, 0), totalSeats);`
  rồi `availableSeats = totalSeats - used`.

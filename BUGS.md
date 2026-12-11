# Bug report — Vi Vu Việt Tài xế (nmcnpm-taixe/locdz)

Chạy `npm run test`: **381/381 case pass** (54 file). **Không còn case
`it.fails`** — mọi test hồi quy của các bug dưới đây đã chuyển `it.fails` → `it`
và đang xanh, phủ đúng hành vi đã sửa.

Quy trình theo `TESTS-AGENTS.MD` §0.2: đọc code → kết luận **code sai** → giữ
test làm bằng chứng + regression → sửa code cho khớp hợp đồng.

> **BUG-DRV-01..09 đã được fix** (DRV-06..09 trong lần này). Bằng chứng code:
> - BUG-DRV-01 `maskPhone` — `src/utils/format.ts:28-39` luôn che khi < 7 chữ số.
> - BUG-DRV-02 "Tiền mặt dự kiến" — `src/lib/driver/operate.ts:108` cộng theo
>   `fareAmount`.
> - BUG-DRV-03 `TERMINATED` — `src/app/(driver)/_utils/schedule.ts:120,156`
>   (`mapTripStatus` + `assignmentFromStatus` xử lý `TERMINATED`).
> - BUG-DRV-04 open-redirect — `src/lib/auth/paths.ts:14` chặn
>   `[\u0000-\u001f\u007f]`.
> - BUG-DRV-05 kẹp ghế — `src/lib/driver/trips.ts:174-177` kẹp
>   `passengerCapacity`/`passengerCount` hợp lệ.
> - BUG-DRV-06 copy SĐT có handler —
>   `.../dieu-hanh/_components/passengers-panel.tsx:60-62,125`
>   (`writeText(passenger.phone)`) và
>   `.../chuyen/_components/trip-passengers-panel.tsx:17-19,49`
>   (`writeText(passenger.phoneRaw)`).
> - BUG-DRV-07 select/textarea controlled —
>   `.../(chuyen|dieu-hanh)/_hooks/use-incident-modal.ts:21` trả
>   `type`/`description`; `incident-modal.tsx` dùng `value={type}` +
>   `value={description}`.
> - BUG-DRV-08 che SĐT hiển thị màn chi tiết chuyến — `src/lib/driver/trips.ts:257`
>   (`phone: maskPhone(...)`, giữ `phoneRaw` là số thật để copy).
> - BUG-DRV-09 thao tác vận hành lỗi được báo —
>   `src/app/(driver)/dieu-hanh/_hooks/use-dieu-hanh-page.ts:30-77` bọc
>   `try/catch` + `alert` cho đón/trả/thu tiền/kết thúc chuyến.

---

## Đã fix trong lần này (chi tiết)

### BUG-DRV-06 — Nút "Copy SĐT"/"Sao chép số điện thoại" không có handler

- **Đã fix**: hai nút giờ có `onClick` gọi `navigator.clipboard?.writeText(...)`
  (optional chaining + `.catch` an toàn cho trình duyệt chặn clipboard), copy số
  thật (`Passenger.phone` / `TripDetailPassenger.phoneRaw`).
- **Test hồi quy** (đang xanh): `.../dieu-hanh/_components/__tests__/passengers-panel.test.tsx`
  và `.../chuyen/_components/__tests__/trip-passengers-panel.test.tsx`.

### BUG-DRV-07 — Modal "Báo sự cố" không xoá UI sau khi gửi

- **Đã fix**: `<select>`/`<textarea>` chuyển sang controlled (`value`), hook trả
  `type`/`description`, reset state sau khi gửi. Đồng thời modal xoá form khi bấm
  Đóng/Hủy (`handleOpenChange`) để lần mở sau không giữ draft cũ (modal luôn
  mounted nên state sống qua các lần đóng/mở).
- **Test hồi quy** (đang xanh):
  `.../chuyen/_components/__tests__/incident-modal.test.tsx` — gồm cả case "bấm
  Hủy khi đang nhập dở → form được xoá".

### BUG-DRV-08 — Màn "Chi tiết chuyến" hiển thị SĐT thô (chưa che)

- **Mức**: Trung bình (lộ SĐT khách; không nhất quán với màn điều hành dùng
  `phoneMasked`).
- **Vị trí**: `src/lib/driver/trips.ts:257` + hiển thị tại
  `.../chuyen/_components/trip-passengers-panel.tsx:44`.
- **Đã fix**: `phone: maskPhone(p.passengerPhone || "")`; `phoneRaw` giữ số thật
  cho nút copy.
- **Test hồi quy** (đang xanh): `src/lib/driver/__tests__/trips.test.ts` — assert
  `phone` đã che, `phoneRaw` là số thật.

### BUG-DRV-09 — Lỗi API khi vận hành chuyến không được thông báo

- **Mức**: Trung bình (tài xế tưởng thao tác thành công khi thực ra thất bại;
  promise reject bị bỏ rơi, không có phản hồi nào).
- **Vị trí**: `src/app/(driver)/dieu-hanh/_hooks/use-operate-trip.ts` (`runAction`
  rethrow) + nơi gọi ở `passengers-panel.tsx`, `trip-sidebar.tsx`.
- **Đã fix**: `use-dieu-hanh-page.ts:30-77` bọc `try/catch` + `alert` cho
  đón/trả/thu tiền/kết thúc chuyến — đồng bộ với màn chi tiết chuyến
  (`use-chuyen-page.ts`).
- **Test hồi quy** (đang xanh):
  `.../dieu-hanh/_hooks/__tests__/use-dieu-hanh-page.test.tsx` — lỗi nghiệp vụ
  (code ≠ 0) và lỗi mạng đều báo cho tài xế, không ném ra ngoài.

---

## Ghi nhận thêm (rủi ro thấp, chưa coi là bug)

- `formatMoney(NaN)`/`formatMoney(Infinity)` không chặn → `"NaN ₫"`/`"∞ ₫"`
  (`formatCurrency` mới chặn). Caller hiện luôn truyền `Number(...)`.
- `formatTime` dùng TZ cố định `Asia/Ho_Chi_Minh` nhưng `formatLocalTime` /
  `formatInspection` dùng TZ máy → nhãn có thể lệch nếu máy chạy TZ khác.
- `global-states/session-store.ts` không theo dõi `expiresIn` → phiên có thể
  "sống" khi access token đã hết hạn.
- `useLogin` (`src/app/dang-nhap/_hooks/use-login.ts`) không tự chặn double-submit
  ở tầng hook (dựa vào nút disabled ở component).
- `session-store.login` chỉ ghi `refreshToken` khi có giá trị ⇒ token refresh cũ
  có thể còn lại nếu backend không trả refresh token mới.
- Nút "Copy SĐT" nuốt lỗi im lặng (`.catch(() => {})`) và copy chuỗi rỗng khi
  thiếu SĐT — không phản hồi "đã copy".
- "Thu tiền" im lặng khi `fareAmount ≤ 0`/NaN (`passengers-panel.tsx`).
- `ConfirmModal` (`.../dieu-hanh/_components/confirm-modal.tsx`) là component
  chết: luôn `hidden`, nút "Hủy"/"Xác nhận" không handler; "Kết thúc chuyến" kết
  thúc ngay, không hỏi xác nhận.
- `lateMinutes` (`.../lich-chay/_component/trip-card.tsx:125`) không được set
  trong `normalizeDriverTrip`/`scheduleTripToTrip` ⇒ badge "Trễ" chỉ có trong
  fixture test.
- `use-operate-trip.ts` export `startTrip`/`reload`/`today` nhưng
  `useDieuHanhPage` không dùng (dead exports).
- Reset form "Báo sự cố" ngay trong `handleSubmit` (không chờ kết quả của API) ⇒
  nếu gửi lỗi, tài xế phải nhập lại — giữ nguyên theo hợp đồng test BUG-DRV-07.

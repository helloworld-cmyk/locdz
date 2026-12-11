# Test plan — Vi Vu Việt Tài xế (nmcnpm-taixe/locdz) — Cổng tài xế

> Theo `TESTS-AGENTS.MD`. Đã triển khai + chạy **Vitest** (unit + integration +
> UI component). Kết quả: **14 file / 91 case pass**, trong đó 3 case `it.fails`
> là bug đã xác nhận (`BUGS.md`).

## 1. Mục tiêu & phạm vi

- **In-scope**: tiện ích thuần (`utils/format`, `utils/route`, `utils/storage`),
  normalize nghiệp vụ (`lib/driver/operate`, `lib/driver/trips`), orchestration
  auth (`lib/auth/session`, `lib/auth/paths`), Zustand session-store, lớp API
  (envelope + refresh 401 + `driver/errors`), UI (`Icon`, `AccessDenied`).
- **Out-of-scope**: E2E Playwright (§12), backend.
- Điểm nhấn: `src/utils/format.ts` phụ thuộc TZ → mọi test pin
  `TZ=Asia/Ho_Chi_Minh`.

## 2. Tham chiếu

- `AGENTS.md` + `.agents/api-structure.md` (endpoint `src/api/<domain>/api`).
- `TESTS-AGENTS.MD` §0, §4, §5, §6 (bản đồ bug).
- Kiểu `src/types/*`; route `dang-nhap`, `(main)`, `(driver)/*`.

## 3. Rủi ro & ưu tiên

| Rủi ro | Mức | Vì sao dễ vỡ |
|---|---|---|
| Đăng nhập/kiểm quyền DRIVER | Cao | Không phải DRIVER vẫn vào được |
| Refresh token 401 | Cao | Vòng refresh, mất phiên |
| Tiến độ chuyến & tiền mặt | Cao | Cộng sai fare/collected, chia 0 |
| Che SĐT hành khách (PII) | Cao | Rò rỉ thông tin cá nhân |
| Tách tên tuyến | Trung bình | Nhiều dấu phân cách, 1 vế |
| TZ `formatTime` vs `formatLocalTime` | Trung bình | Nhãn giờ lệch |

## 4. Môi trường

- Vitest + jsdom + RTL + MSW; `TZ=Asia/Ho_Chi_Minh`; `@` → `src`.
- API qua `NEXT_PUBLIC_API_URL`, fallback `http://localhost:8080` (MSW chặn).
- Lệnh: `npm run test`, `npm run lint`, `npx tsc --noEmit`.

## 5. Chiến lược

- `utils`/`lib`: boundary + error + dữ liệu xấu (ưu tiên ★ của TESTS-AGENTS).
- `lib/auth/session`: integration với store + queryClient + MSW (DRIVER/non-DRIVER/network).
- API: envelope, 401 refresh retry 1 lần, refresh fail, đồng thời.
- UI: RTL cho `Icon` (20 icon) và `AccessDenied` (đăng xuất thật qua MSW).
- **KHÔNG test**: code ngoài `src/`.

## 6. Test scenario

| ID | Scenario | Actor | Ưu tiên | Loại case |
|---|---|---|---|---|
| SC-01 | Đăng nhập DRIVER hợp lệ | DRIVER | P0 | Integration |
| SC-02 | Từ chối tài khoản không phải DRIVER / chưa ACTIVE | non-DRIVER | P0 | Integration |
| SC-03 | `/me` lỗi mạng → giữ phiên tạm | DRIVER | P1 | Integration |
| SC-04 | Phiên 401 → refresh & retry 1 lần; refresh chết → logout | DRIVER | P0 | Integration |
| SC-05 | Vận hành chuyến: tiến độ đón/trả, tiền mặt | DRIVER | P0 | Functional |
| SC-06 | Che SĐT hành khách | DRIVER | P0 | Functional |
| SC-07 | Tách tên tuyến lịch chạy | DRIVER | P1 | Functional |
| SC-08 | Lịch tuần: chọn ngày, gán chuyến | DRIVER | P1 | Functional |
| SC-09 | Hồ sơ tài xế + trạng thái GPLX | DRIVER | P1 | Functional |
| SC-10 | Đăng xuất dù API lỗi | DRIVER | P1 | Integration |
| SC-11 | Màn chặn truy cập + đăng xuất | — | P1 | UI |
| SC-12 | Chuẩn hoá lỗi API tài xế | DRIVER | P1 | Functional |

## 7. Functional test case (trích)

| ID | Bước | Dữ liệu | Kết quả mong đợi | Truy vết |
|---|---|---|---|---|
| TC-01 | `splitRouteName("Hà Nội đi Vinh")` | — | `["Hà Nội","Vinh"]` | `utils/__tests__/route.test.ts` ★ |
| TC-02 | `formatDuration(90)` | — | `"1 giờ 30 phút"` | `utils/__tests__/format.test.ts` ★ |
| TC-03 | `maskPhone("123456")` | 6 số | **hiện trả nguyên bản → BUG-DRV-01** | format.test.ts (`it.fails`) |
| TC-04 | `normalizeOperateTrip` 2 khách chưa thu | — | "Tiền mặt dự kiến" **hiện 0đ → BUG-DRV-02** | `lib/driver/__tests__/operate.test.ts` (`it.fails`) |
| TC-05 | `normalizeOperateTrip` 0 khách | — | `percent=0`, không chia 0 | operate.test.ts |
| TC-06 | `normalizeTripDetail` steps ACCEPTED | — | `[done,done,current,upcoming]` | `lib/driver/__tests__/trips.test.ts` |
| TC-07 | `mapTripStatus("TERMINATED","ACCEPTED")` | — | **hiện `da-nhan` → BUG-DRV-03** | `(driver)/_utils/__tests__/schedule.test.ts` (`it.fails`) |
| TC-08 | `periodFromTime` các mốc 12/14/18 | — | Trưa/Chiều/Tối | schedule.test.ts |
| TC-09 | `pickFocusDate` chỉ có ngày quá khứ | — | lấy ngày cuối | schedule.test.ts |
| TC-10 | `normalizeProfile` status ≠ ACTIVE | — | "Hết hiệu lực", không badge | `ho-so/_utils/__tests__/profile.test.ts` |
| TC-11 | `safeRedirectPath("/dang-nhap?x")` | — | fallback (chống vòng lặp) | `lib/auth/__tests__/paths.test.ts` |
| TC-12 | `runDriverRequest` ApiError | — | `DriverApiError` + status | `api/driver/__tests__/errors.test.ts` |

## 8. UI test case

| ID | Element/Màn | Trạng thái | Hành động | Kết quả mong đợi | A11y |
|---|---|---|---|---|---|
| UI-01 | `Icon` | 20 icon | render | mỗi icon ra `<svg>`, nhận className | — |
| UI-02 | `AccessDenied` | có/không `onRetry` | bấm "Thử lại", "Đăng xuất" | onRetry gọi; đăng xuất xoá phiên + về `/dang-nhap` | heading/role button |
| UI-03 | `/dang-nhap` | default/loading/lỗi | (E2E §12) | — | focus ô lỗi; 320px |
| UI-04 | `/lich-chay`, `/dieu-hanh` | empty/loading/error | (E2E §12) | — | bàn phím; 1280/768 |

## 9. Integration test case

| ID | Đường đi | Giả lập | Kết quả mong đợi |
|---|---|---|---|
| IT-01 | `loginRequest` DRIVER | MSW login+`/me` | lưu token, set user, cache `/me` |
| IT-02 | không phải DRIVER | `/me` authority CUSTOMER | `AuthApiError 403`, xoá phiên + cache |
| IT-03 | `/me` lỗi mạng | MSW 500 | giữ phiên tạm, tên từ identifier |
| IT-04 | `/me` INVALID_TOKEN | MSW 401+refresh 401 | xoá phiên, báo 502 |
| IT-05 | 401 → refresh OK | MSW 401→200 | retry 1 lần, lưu token mới |
| IT-06 | refresh fail | MSW 401+401 | xoá token, `clearSession()` |
| IT-07 | logout API lỗi | MSW 500 | vẫn xoá phiên + cache `/me` |
| IT-08 | 2 request 401 đồng thời | MSW delay | refresh 1 lần |
| IT-09 | `AccessDenied` đăng xuất | MSW logout | routing mock + store cleared |

## 10. Test data

- Fixtures: `src/test/fixtures/{operate-trip,me,schedule-trips,profile}.ts`.
- `makeOperateData/makePassenger`, `makeMe` (DRIVER/CUSTOMER/PENDING),
  `makeScheduleTrip`, `makeProfile`.
- Ma trận biên: tên tuyến 1 vế/nhiều dấu/rỗng; SĐT rỗng/ngắn/đủ/lạ;
  tiền `0/null/NaN/Infinity/âm`; thời lượng `0/-1/null/NaN/>60`; ISO rỗng/`"abc"`/
  hôm nay (ranh giới `formatWhen`); danh sách rỗng/trùng; token thiếu/hết hạn/refresh chết.

## 11. Entry/exit criteria

- **Entry**: devDeps test đã cài; `npm run lint` + `npx tsc --noEmit` xanh.
- **Exit**: 91/91 case pass; 3 bug đã ghi `BUGS.md` + `it.fails`; không `.skip`.

## 12. Lệch đã biết / rủi ro còn lại

- **BUG-DRV-01/02/03**: xem `BUGS.md` (chưa sửa code).
- E2E Playwright chưa chạy (thiếu browser). Cần backend + seed tài xế để chạy.
- Rủi ro thấp khác: `formatMoney(NaN/Infinity)` ra `"NaN ₫"`/`"∞ ₫"`;
  `formatTime` (TZ cố định) vs `formatLocalTime` (TZ máy) có thể lệch khi máy
  không ở `Asia/Ho_Chi_Minh`; `session-store` không theo dõi `expiresIn`;
  `useLogin` chưa tự chặn double-submit ở tầng hook (dựa vào nút disabled).

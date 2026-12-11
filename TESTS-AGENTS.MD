# TESTS-AGENTS.MD — Vi Vu Việt Tài xế (nmcnpm-taixe/locdz) — Cổng tài xế

> Tài liệu quy tắc **kiểm thử** cho repo này. Đọc kèm `AGENTS.md` (quy tắc code
> + API conventions). File này chỉ bổ sung phần test.
>
> **Vị trí repo**: project nằm trong `nmcnpm-taixe/locdz/` (đây là repo Git
> thật). File này đặt tại gốc project đó, cạnh `AGENTS.md`.

Đối tượng repo: FE tài xế (Next.js 16 App Router + React 19 + Tailwind v4 +
Zustand + axios + TanStack Query). Backend thật ở `../ViVuViet-backend`.

Đặc thù repo:
- Logic thuần tập trung ở `src/lib/` (`storage`, `auth`, `driver` normalize) và
  `src/utils/` (`format`, `route`, `storage`) — **đây là nơi test giá trị cao nhất**.
- Endpoint theo API conventions (`AGENTS.md`): `src/api/<domain>/api/` export
  `<verb><Noun>API`, hook ở `src/api/<domain>/tanstack/`.
- Truy cập API qua `NEXT_PUBLIC_API_URL`; đọc ở `src/api/client/base.ts`.

---

## 0. Nguyên tắc vàng (BẮT BUỘC, đọc trước mọi thứ)

> Đây là phần quan trọng nhất. Vi phạm các nguyên tắc này = task test bị coi là
> chưa hoàn thành, dù CI xanh.

### 0.1. Test phải PHƠI BÀY điểm yếu, không phải để xanh (bug-first)

- Mục tiêu của test **không phải** là "chạy xanh cho vui", mà là **tìm ra bug,
  lỗ hổng logic, biên sai, luồng lỗi chưa xử lý**. Suite toàn happy path xanh là
  suite **vô dụng**.
- Mỗi feature/suite mới **phải** phủ tối thiểu (checklist §6):
  1. **Happy path** 2. **Error path** (API lỗi, mạng lỗi, 401/403, envelope ≠ 0)
  3. **Boundary** (0/1/rỗng/max/vượt max/âm/null/NaN)
  4. **Dữ liệu xấu** (thiếu trường, chuỗi lạ, sai kiểu, toạ độ/ngày sai)
  5. **Quyền** (không phải DRIVER, tài khoản bị khóa, phiên hết hạn)
  6. **Đồng thời / vòng lặp** (double-tap nhận chuyến, race refresh 401).
- Case khiến code hiện tại fail → **nghi vấn bug thật**. Ghi thành regression,
  xử lý theo §7; **tuyệt đối không** nới assertion / `.skip()` để né.
- Cấm "green washing": xoá/`.skip` case khó; mock trả về đúng thứ rồi assert lại
  mock; test implementation nội bộ; `toBeTruthy()` tràn lan.

### 0.2. Khi test FAIL: đọc CODE trước, phân xử ai sai

Thứ tự bắt buộc khi test đỏ:

1. **Đọc lại code sản phẩm** liên quan (không sửa ngay). Xác định **hợp
   đồng/mong đợi** (User Story + AC, `AGENTS.md` + `.agents/api-structure.md`,
   kiểu trong `src/types/`, hành vi backend) và **code thực tế đang làm gì**.
2. **Kết luận ai sai:**
   - **CODE sai** → bug. **Giữ nguyên test** (bằng chứng + regression); nếu
     trong phạm vi thì **sửa CODE**. Ghi file:line, input, thực vs mong đợi.
   - **TEST sai** → **sửa TEST** khớp hành vi đúng.
   - **Không rõ** → đối chiếu backend `../ViVuViet-backend`.
3. **Tuyệt đối không**: sửa code chỉ để test xanh; sửa test để hợp thức hoá hành
   vi sai.

> Câu chốt: *"Sửa code hay sửa test, phải quyết định bằng việc ĐỌC code, không
> phải bằng việc muốn test xanh."*

### 0.3. Khác

- Tên test + mô tả + comment: **tiếng Việt**.
- 1 test = 1 hành vi; tên test nói rõ *input → kết quả mong đợi*.
- Không phụ thuộc giờ máy / timezone / mạng thật / thứ tự chạy. **Đặc biệt**:
  `src/utils/format.ts` dùng timezone cố định `Asia/Ho_Chi_Minh` cho `formatTime`
  nhưng `formatLocalTime` dùng TZ máy → **phải pin TZ** khi test (xem §5.6).
- Unit/integration chạy offline (mock HTTP bằng MSW).

---

## 1. Phân cấp kiểm thử & 6 hạng mục bắt buộc

| # | Hạng mục | Bản chất | Ở đâu |
|---|---|---|---|
| 1 | **Test plan** | Kế hoạch test cho 1 feature: phạm vi, rủi ro, môi trường, tiêu chí vào/ra | `docs/testing/test-plan-<feature>.md` |
| 2 | **Test scenario** | Kịch bản mức cao, 1 dòng/kịch bản | Trong file test plan |
| 3 | **Functional test case** | Case chức năng: bước + kết quả mong đợi, truy vết AC | Test plan / `*.test.ts` |
| 4 | **UI test case** | Render, trạng thái, tương tác, responsive, a11y | `tests/e2e/*.spec.ts` (Playwright) + RTL |
| 5 | **Integration test case** | API ↔ interceptor ↔ store ↔ hook ↔ component | `src/**/*.test.ts(x)` + MSW |
| 6 | **Test data** | Fixture/factory + ma trận biên | `src/test/fixtures/`, `tests/fixtures/` |

Quan hệ: **Test plan** chứa **Test scenario**; mỗi scenario triển khai bằng nhiều
**Functional / UI / Integration test case**; tất cả dùng **Test data** chung.

---

## 2. Stack kiểm thử & cấu hình

### 2.1. Bộ công cụ chuẩn

Repo chưa có hạ tầng test (`package.json` chỉ có `dev/build/start/lint`).

| Việc | Công cụ |
|---|---|
| Runner unit/integration | **Vitest** |
| Render component + hook | **@testing-library/react**, **@testing-library/user-event**, **@testing-library/jest-dom** |
| Môi trường DOM | **jsdom** |
| Mock HTTP (axios) | **MSW** (`msw/node`) |
| E2E/UI | **Playwright** (`@playwright/test`) + Playwright MCP |

```bash
npm i -D vitest @vitest/coverage-v8 jsdom \
  @testing-library/react @testing-library/user-event @testing-library/jest-dom \
  vite-tsconfig-paths msw @playwright/test
```

`package.json` scripts:

```json
{
  "test": "vitest run",
  "test:watch": "vitest",
  "test:coverage": "vitest run --coverage",
  "test:e2e": "playwright test",
  "typecheck": "tsc --noEmit"
}
```

### 2.2. `vitest.config.ts`

```ts
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [tsconfigPaths(), react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["src/test/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    exclude: ["node_modules/**", ".next/**", "tests/e2e/**"],
    coverage: { provider: "v8", reporter: ["text", "html"] },
  },
});
```

- `src/test/setup.ts`: `@testing-library/jest-dom`, MSW server, mock
  `next/navigation`, `matchMedia`, `IntersectionObserver` (dùng bởi
  `use-popover-position.ts`, `use-date-picker.ts`), và pin **`TZ=Asia/Ho_Chi_Minh`**
  + `vi.setSystemTime` (rất quan trọng cho `src/utils/format.ts`).
- Mock `next/navigation`, `next/image`, `next/font` — không import thật trong unit
  test. Đọc `node_modules/next/dist/docs/` cho hành vi Next 16.

### 2.3. `playwright.config.ts`

```ts
import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  webServer: {
    command: "npm run dev -- -p 3300",
    url: "http://localhost:3300",
    reuseExistingServer: !process.env.CI,
  },
  use: { baseURL: "http://localhost:3300", trace: "on-first-retry" },
});
```

> Cả 3 FE mặc định cổng 3000 — khi test song song, tài xế dùng cổng riêng
> (**3300**) để không đụng khách (3100)/admin (3200).

---

## 3. Vị trí & đặt tên file test

- **Unit / integration**: cạnh source, hậu tố `*.test.ts` / `*.test.tsx`, trong
  `__tests__/` cùng cấp:
  - `src/utils/__tests__/format.test.ts`, `src/utils/__tests__/route.test.ts`
  - `src/lib/driver/__tests__/operate.test.ts`, `src/lib/auth/__tests__/session.test.ts`
  - `src/global-states/__tests__/session-store.test.ts`
  - `src/api/driver/trips/api/__tests__/*.test.ts`
- **E2E/UI**: `tests/e2e/<route>.spec.ts`.
- **Fixtures/factory**: `src/test/fixtures/*`, `tests/fixtures/*`.
- **Test plan**: `docs/testing/test-plan-<feature>.md`.

---

## 4. Tầng ↔ loại test ↔ ví dụ thật trong repo

| Tầng | File tiêu biểu | Loại test | Công cụ |
|---|---|---|---|
| Tiện ích thuần | `src/utils/format.ts`, `src/utils/route.ts`, `src/lib/driver/trips.ts`, `src/lib/auth/paths.ts`, `src/app/(driver)/_utils/schedule.ts`, `ho-so/_utils/profile.ts` | Functional + Boundary | Vitest |
| Normalize nghiệp vụ | `src/lib/driver/operate.ts` (`normalizeOperateTrip`) | Functional + Boundary | Vitest |
| Orchestration auth | `src/lib/auth/session.ts` (`loginRequest`/`logoutRequest`) | Integration (store + queryClient + API) | Vitest + MSW |
| Store (Zustand) | `src/global-states/session-store.ts` | Functional + Integration (SSR-safe) | Vitest |
| API client/interceptor | `src/api/client/*`, `src/api/method.ts`, `src/api/types.ts`, `src/api/interceptor.ts`, `src/api/query-client.ts` | Integration | Vitest + MSW |
| Endpoint | `src/api/{auth,driver/profile,driver/trips}/api/*.ts`, `src/api/driver/errors.ts` | Integration | Vitest + MSW |
| Hook react-query | `src/api/auth/tanstack/*` | Integration | Vitest + RTL `renderHook` |
| Hook trang | `src/app/(driver)/{chuyen,dieu-hanh,lich-chay,ho-so}/_hooks/*`, `src/app/(main)/_hooks/use-driver-header.ts` | Integration | Vitest + RTL |
| Component | `src/components/**`, `src/app/**/_components/*` | UI | RTL + Playwright |
| Luồng end-to-end | `src/app/dang-nhap`, `(main)`, `(driver)/*` | UI/E2E | Playwright |

---

## 5. Template từng hạng mục

### 5.1. Test plan

```md
# Test plan — <Feature/Màn>
## 1. Mục tiêu & phạm vi        (in/out-of-scope)
## 2. Tham chiếu                (User Story/AC, AGENTS + api-structure, endpoint)
## 3. Rủi ro & ưu tiên          (risk → mức → vì sao dễ vỡ)
## 4. Môi trường                (cổng 3300, NEXT_PUBLIC_API_URL, tài khoản tài xế)
## 5. Chiến lược                (unit/lib %, integration, UI; cái gì KHÔNG test)
## 6. Test scenario             (§5.2)
## 7. Functional test case      (§5.3)
## 8. UI test case              (§5.4)
## 9. Integration test case     (§5.5)
## 10. Test data                (§5.6)
## 11. Entry/exit criteria
## 12. Lệch đã biết / rủi ro còn lại
```

**Entry**: feature merge, `npx tsc --noEmit` + `npm run lint` xanh, API/mock sẵn
sàng, có tài khoản DRIVER. **Exit**: 100% case P0/P1 pass; case fail đã ghi bug
hoặc xác nhận "code đúng"; coverage tầng thuần ≥ mục tiêu.

### 5.2. Test scenario

| ID | Scenario | Actor | Ưu tiên | AC | Loại |
|---|---|---|---|---|---|
| SC-01 | Đăng nhập tài khoản DRIVER hợp lệ | DRIVER | P0 | AC-L1 | Functional+UI |
| SC-02 | Từ chối đăng nhập tài khoản không phải DRIVER | non-DRIVER | P0 | AC-L2 | Integration |
| SC-03 | Nhận chuyến trong lịch chạy | DRIVER | P0 | AC-T1 | Integration+UI |
| SC-04 | Từ chối chuyến (kèm lý do) | DRIVER | P1 | AC-T2 | Functional |
| SC-05 | Cập nhật trạng thái hành khách đã đón/đã trả | DRIVER | P0 | AC-O1 | Integration |
| SC-06 | Thu tiền mặt của hành khách | DRIVER | P0 | AC-O2 | Functional |
| SC-07 | Báo sự cố chuyến | DRIVER | P1 | AC-O3 | Integration+UI |

### 5.3. Functional test case

| ID | Bước | Dữ liệu | Kết quả mong đợi | Truy vết |
|---|---|---|---|---|
| TC-01 | `splitRouteName("Hà Nội - Vinh")` | — | `["Hà Nội","Vinh"]` | `utils/route.ts` |
| TC-02 | `splitRouteName("Hà Nội đi Vinh")` | — | `["Hà Nội","Vinh"]` | `utils/route.ts` |
| TC-03 | `splitRouteName("Hà Nội")` | 1 vế | `["Hà Nội",""]` | `utils/route.ts` |
| TC-04 | `formatDuration(0)` / `(-5)` / `(90)` | 90 | `—` / `—` / `1 giờ 30 phút` | `utils/format.ts` |
| TC-05 | `normalizeOperateTrip(data)` đủ trường | 2 khách đón 1 | `progress.boarded=1`,`percent=50` | `lib/driver/operate.ts` |

### 5.4. UI test case

| ID | Màn | Trạng thái cần phủ | Hành động | Kết quả mong đợi | A11y/Responsive |
|---|---|---|---|---|---|
| UI-01 | `/dang-nhap` | default/loading/lỗi | nhập sai mật khẩu, submit | hiển thị message, không vào `(driver)` | focus ô lỗi; 320px ok |
| UI-02 | `/lich-chay` | empty/loading/error | bấm "Nhận chuyến" | nút chuyển trạng thái, không double | bàn phím nhận được; 1280/768 |
| UI-03 | `/dieu-hanh` | chưa nhận/đang chạy/hoàn thành | đánh dấu hành khách, thu tiền | tiến độ + "đã thu" cập nhật | trạng thái có nhãn |

Mọi UI case phủ: default/empty/loading/error; trạng thái tương tác
(disabled/focus/submitting); responsive 320/768/1280; a11y (`getByRole`/`getByLabelText`).

### 5.5. Integration test case

| ID | Đường đi | Giả lập | Kết quả mong đợi |
|---|---|---|---|
| IT-01 | `loginRequest` không phải DRIVER | `/me` trả role≠DRIVER | ném `AuthApiError`, `clearSession()`, xoá cache `/me` |
| IT-02 | `loginRequest` khi `/me` lỗi mạng | MSW network error | giữ phiên tạm (tên từ identifier), không ném |
| IT-03 | gọi API khi 401, refresh OK | MSW 401→200 | tự gắn token mới, retry đúng 1 lần |
| IT-04 | `accept-trip` khi mạng lỗi | MSW timeout | hiển thị lỗi, không đổi trạng thái lạc quan sai |
| IT-05 | `logoutRequest` | `logoutAPI` fail | vẫn xoá phiên + cache local |

### 5.6. Test data

- **Fixture**: `src/test/fixtures/` — `operate-trip.ts` (đủ trạng thái
  `SCHEDULED/ACCEPTED/IN_PROGRESS/COMPLETED/CANCELLED/REJECTED`, khách có/không
  `paymentCollected`), `me-driver.ts` (DRIVER / CUSTOMER / tài khoản bị khóa),
  `trips.ts`.
- **Factory**: `makePassenger({ passengerTripStatus:'DROPPED_OFF' })`,
  `makeOperateTrip({ passengers: [] })`.
- **Ma trận biên** (bắt buộc mọi tham số):

| Loại | Giá trị thử |
|---|---|
| Chuỗi route | 1 vế, nhiều dấu `-`/`→`/`->`/`đi`/`đến`, rỗng, khoảng trắng |
| SĐT | `""`, `"123"`, `"0912345678"`, có ký tự lạ, > 11 số |
| Số tiền | `0`, `null`, `NaN`, `Infinity`, âm, rất lớn |
| Thời lượng/khoảng cách | `0`, `-1`, `null`, `NaN`, > 60 phút |
| ISO ngày | rỗng, `"abc"`, hợp lệ, lệch TZ, hôm nay (ranh giới `formatWhen`) |
| Danh sách | `undefined`, `null`, `[]`, 1 phần tử, trùng lặp |
| Phiên/quyền | thiếu token, hết hạn, sai role, refresh chết |

- **Thời gian**: pin `TZ=Asia/Ho_Chi_Minh` + `vi.setSystemTime(...)`; test
  `formatWhen` ở ranh giới nửa đêm (local vs `Asia/Ho_Chi_Minh`).

---

## 6. Danh mục điểm yếu cần khai thác (theo code thật)

> "Bản đồ bug" — viết test cố tình tấn công từng mục; đỏ thì đi §7.

**Tiện ích thuần**
- `src/utils/format.ts`:
  - `maskPhone` — **số < 7 chữ số trả nguyên bản gốc (rò rỉ PII)** → test biên
    `"123"`, `"1234567"`, số có ký tự lạ; kỳ vọng che đúng `head *** tail`.
  - `formatMoney`/`formatCurrency` — `null`/`undefined`/`NaN`/`Infinity`/âm.
  - `formatTime` dùng **TZ cố định `Asia/Ho_Chi_Minh`** nhưng `formatLocalTime`
    dùng **TZ máy** → test cùng ISO khi pin TZ khác để lộ bất nhất.
  - `formatWhen` — nhãn "Hôm nay" đúng ở ranh giới nửa đêm.
  - `formatDuration`/`formatDistance`/`formatInspection` — `0`, âm, `null`, `NaN`.
- `src/utils/route.ts` — `splitRouteName`: tách theo `-`/`–`/`—`/`→`/`->`/`đi`/
  `đến`; 1 vế; rỗng; tên chứa "đi"/"đến" như một phần từ (kiểm tra false-split);
  phần còn lại join `" - "`.

**Normalize nghiệp vụ**
- `src/lib/driver/operate.ts` — `normalizeOperateTrip`:
  - `progress.percent` = `round((boarded+dropped)/total*100)`, `total=0` → `0`
    (không chia 0).
  - `paid = !!paymentCollected || collectedAmount > 0` → test 2 nguồn lệch nhau;
    `cashCollected` chỉ cộng khi `paid`.
  - `stopsDone = min(totalStops, boarded+dropped)`; `totalStops` tính ra sao với
    0 khách.
  - `trip`/`vehicle`/`passengers` thiếu → default `""`/`?? {}` (không crash).
  - `splitRouteName` cấp `from`/`to` cho stops; trạng thái stop theo `trip.status`.

**Orchestration auth**
- `src/lib/auth/session.ts` — `loginRequest`:
  - `tokens.accessToken` rỗng/thiếu → `AuthApiError` 502.
  - `getDriverAccessDenial(me)` truthy (không phải DRIVER / bị khóa) →
    `clearSession()` + **`getQueryClient().clear()`** + ném 403.
  - `/me` lỗi network → **giữ phiên tạm**, không ném (RequireSession kiểm lại).
  - `displayNameFromIdentifier` — email/`a.b_c-d`/rỗng → "Tài xế".
  - `logoutRequest` — `logoutAPI` fail vẫn phải xoá phiên + cache.
- `src/lib/auth/paths.ts` — danh sách path công khai/được bảo vệ (điều hướng
  đúng, chống vòng lặp redirect).

**Store**
- `src/global-states/session-store.ts` — SSR-safety (không đọc `window` lúc tạo);
  `hydrate` chỉ trong `useEffect`, validate hồ sơ (`typeof name === 'string'`);
  `login`/`setUser`/`clearSession` xử lý đúng storage keys. **Chú ý**: store
  **không theo dõi `expiresIn`** → phiên có thể "sống" khi token đã hết hạn (ghi
  nhận hành vi/đối chiếu với `RequireSession`).

**Lớp API**
- `src/api/interceptor.ts` — envelope `code:0` → unwrap; khác `0` → `ApiError`;
  401: guard `_retry`, chỉ refresh khi có refresh token; refresh fail → xoá token
  + `clearSession()`.
- `src/api/client/base.ts` — `NEXT_PUBLIC_API_URL`, fallback
  `http://localhost:8080`; bỏ dấu `/` cuối.
- `src/api/driver/errors.ts` + endpoints (`accept-trip`, `reject-trip`,
  `update-trip-status`, `update-assignment-status`, `update-passenger-status`,
  `collect-passenger-payment`, `report-incident`) — chuyển lỗi thành thông báo
  tiếng Việt; không nuốt lỗi; double-submit không gửi 2 lần.

**Hook / component**
- `RequireSession` / `use-require-session` + `use-driver-access` — chặn khi thiếu
  phiên / sai role; không nháy nội dung sai trước khi hydrate.
- `use-*` của `lich-chay`/`chuyen`/`dieu-hanh` — nhận/từ chối chuyến, cập nhật
  trạng thái, tính tiến độ; hiển thị lỗi mạng đúng.

---

## 7. Quy trình khi test FAIL (bắt buộc theo §0.2)

```
Test đỏ
  │
  ├─(1) ĐỌC LẠI CODE liên quan (không sửa)
  ├─(2) Đối chiếu HỢP ĐỒNG: User Story/AC, AGENTS + .agents/api-structure.md, types, backend
  │
  ├─(3) CODE sai? ─ có ─▶ BUG
  │                        • Giữ test (bằng chứng + regression)
  │                        • Sửa CODE cho đúng hợp đồng (nếu trong phạm vi)
  │                        • Ghi: file:line, input, thực vs mong đợi
  │
  └─(3) TEST sai? ─ có ─▶ SỬA TEST khớp hành vi ĐÚNG
                           (không nới assertion để né)

CẤM: sửa code cho test xanh; sửa test hợp thức hoá hành vi sai; .skip() để né.
```

Sau khi chốt: chạy lại `npm run test`, `npm run lint`, `npx tsc --noEmit`.

---

## 8. Anti-patterns (tuyệt đối tránh)

| Anti-pattern | Vì sao sai |
|---|---|
| Chỉ happy path | CI xanh vô nghĩa |
| Mock trả đúng thứ rồi assert lại mock | Test đang test mock |
| Assert state nội bộ / số lần gọi | Vỡ khi refactor |
| `toBeTruthy()` cho mọi thứ | Không kiểm chứng giá trị |
| Nuốt lỗi bằng `try/catch` trong test | Che giấu fail |
| Phụ thuộc TZ/giờ máy / mạng thật / thứ tự chạy | Flaky |
| `.skip`/`.todo` case khó | Né bug |

---

## 9. Lệnh chạy & Definition of Done

```bash
npm run test          # unit + integration
npm run test:e2e      # UI/E2E khi đổi UI
npm run lint
npx tsc --noEmit
npm run build         # khi đổi API (theo AGENTS.md)
```

**Definition of Done task test:**
- [ ] Có Test plan đủ 6 hạng mục §1 cho feature phạm vi.
- [ ] Mỗi tầng §4 có test; `utils`/`lib` có boundary + error.
- [ ] Đủ 6 nhóm case §0.1 (happy/error/boundary/xấu/quyền/đồng thời).
- [ ] Mọi test đỏ đã phân xử §7.
- [ ] Không `.skip` che bug; không nới assertion.
- [ ] `npm run test`, `npm run lint`, `npx tsc --noEmit` xanh.

---

## 10. Ánh xạ route/domain → suite test

| Route (`src/app/`) | Miền test | Suite đề xuất |
|---|---|---|
| `dang-nhap/` | Đăng nhập tài xế | `lib/auth/__tests__/session.test.ts` ★, e2e `dang-nhap.spec.ts` |
| `(main)/` | Trang chính + header tài xế | `use-driver-header.test.ts`, e2e `main.spec.ts` |
| `(driver)/lich-chay/` | Lịch chạy, nhận/từ chối chuyến | `_utils/schedule.test.ts`, e2e `lich-chay.spec.ts` |
| `(driver)/chuyen/` | Chi tiết chuyến, hành khách, timeline | `lib/driver/operate.test.ts` ★, e2e `chuyen.spec.ts` |
| `(driver)/dieu-hanh/` | Vận hành chuyến, thu tiền, sự cố | `_hooks/use-operate-trip.test.ts`, e2e `dieu-hanh.spec.ts` |
| `(driver)/ho-so/` | Hồ sơ, bằng lái | `ho-so/_utils/profile.test.ts`, e2e `ho-so.spec.ts` |
| `(driver)/layout.tsx` | Guard phiên | `use-require-session.test.ts` ★ |
| `src/utils/format.ts` | Định dạng | `utils/__tests__/format.test.ts` ★ |
| `src/utils/route.ts` | Tách tên tuyến | `utils/__tests__/route.test.ts` ★ |
| `src/api/**` | Envelope, 401, endpoints | `interceptor.test.ts`, `api/**/__tests__/*.test.ts` |
| `src/global-states/session-store.ts` | Phiên | `__tests__/session-store.test.ts` ★ |

★ = ưu tiên làm trước (logic thuần/nghiệp vụ, nhiều biên, ít phụ thuộc).

---

## 11. Môi trường & tài khoản test

- **Backend**: `../ViVuViet-backend`, mặc định `http://localhost:8080`
  (`src/api/client/base.ts` đọc `NEXT_PUBLIC_API_URL`).
- **FE tài xế**: dev cổng **3300** khi test song song.
- **Tài khoản tài xế**: do hãng cấp (role `DRIVER`, gắn hãng ACTIVE). Nếu chưa
  có, tạo qua cổng admin `nmcnpm-admin` (màn quản lý tài xế) rồi dùng để E2E.
  Không hardcode mật khẩu thật vào test — đọc từ `.env.test` (không commit).
- **Unit/integration**: MSW chặn HTTP, không cần backend.
- **E2E**: cần backend + seed (hãng, tuyến, xe, tài xế, chuyến được phân công).
- **Dữ liệu nhạy cảm**: SĐT hành khách là PII — dùng fixture giả; không log raw.

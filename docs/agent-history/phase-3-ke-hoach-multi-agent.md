# Phase 3 · Kế hoạch triển khai multi-agent

Phạm vi: Giai đoạn 3 trong [kế hoạch triển khai](../ke-hoach-trien-khai.md), gồm FR-PA-02 → FR-PA-06 và FR-OR-06 → FR-OR-08. Nguồn thiết kế duy nhất là [đặc tả Giai đoạn 3](../interfaces-design/SEvent-Giai-doan-3-Dang-ky-phien-va-danh-sach-cho.docx), gồm chữ và 5 mockup. Khi đặc tả và use case lệch nhau, theo use case về nghiệp vụ, theo đặc tả về giao diện, và ghi lại điểm lệch.

## 1. Vai trò

| Vai trò | Thực hiện bởi | Việc làm | Giới hạn |
| --- | --- | --- | --- |
| Điều phối | Phiên Claude Code chính | Viết brief từng gói, chốt phạm vi, xử lý điểm mơ hồ của đặc tả, chạy check cuối, kiểm tra trực quan bằng Playwright, cập nhật checklist và nhật ký | Không tự code tính năng; chỉ sửa nhỏ khi hợp nhất |
| Coding | Subagent fork từ Điều phối (kế thừa ngữ cảnh) | Code theo brief, viết test, chạy đủ check CI | Chỉ sửa file trong phạm vi brief; không tạo branch, không commit, không đụng GitHub |
| Review | Subagent mới, phiên sạch (quy ước #4: review bằng phiên mới) | Đọc diff, brief, đặc tả và use case; trả danh sách phát hiện theo mức độ | Chỉ đọc, không sửa code |
| Hiển | Người | Review từng gói, commit, push, mở PR, phối hợp backend | Quyết định cuối. Agent **không** tác động GitHub (issue, PR, push) |

## 2. Vòng lặp mỗi gói việc

1. **Brief** · Điều phối ghi phạm vi, file được sửa, tiêu chí lấy từ đặc tả và use case, phần ngoài phạm vi.
2. **Code** · Coding sửa trực tiếp trong working tree, viết test cho logic, chạy `npm run lint`, `format:check`, `typecheck`, `test`, `build`. Không commit. Báo cáo gồm file đã đổi, quyết định đã đưa ra và điểm lệch đặc tả.
3. **Review** · Review đọc `git status` và `git diff` (gồm file mới) theo checklist mục 6. Phát hiện chia mức **Blocker / Major / Minor**, kèm file:dòng và kịch bản lỗi.
4. **Sửa** · Coding sửa hết Blocker và Major. Tối đa 2 vòng review. Còn bất đồng thì Điều phối quyết và ghi lý do vào nhật ký.
5. **Nghiệm thu** · Điều phối chạy lại check, kiểm tra trên trình duyệt ở 1440 × 900, 1024 × 768 và 390 × 844 (với gói có giao diện), ghi nhật ký.
6. **Dừng chờ Hiển** · Điều phối báo kết quả và dừng. Hiển review, commit; xong mới sang gói tiếp theo.

### 2a. Quy trình tối ưu từ P3-1 (rút kinh nghiệm P3-0)

P3-0 mất khoảng 2 giờ mà chưa ra giao diện: làm tầng dữ liệu trước, review 2 vòng, sửa seed tới từng mốc thời gian. Từ P3-1:

- **Gom theo lượt.** Lượt A = P3-1 → P3-3 (màn Participant), lượt B = P3-4 → P3-6 (Organiser và nghiệm thu). Brief viết sẵn cho cả lượt. Coding làm liền các gói, không chờ.
- **Review song song bằng snapshot.** Hết mỗi gói, Coding ghi snapshot working tree thành tree object (`GIT_INDEX_FILE=<tạm> git add -A && git write-tree`, không đổi index hay ref) rồi báo Điều phối. Review đọc `git diff <tree trước> <tree gói>` trong khi Coding làm gói kế.
- **Review 1 vòng.** Chỉ sửa Blocker và Major, sửa ngay sau khi xong gói đang dở. Minor ghi nhật ký.
- **Giữ ngữ cảnh.** Dùng lại cùng Coding agent và cùng Review agent (Review vẫn tách biệt với Coding).
- **Coding tự kiểm giao diện** bằng Playwright ở 3 cỡ màn hình, so với mockup, trước khi báo xong.
- **Dừng chờ Hiển theo lượt**, không theo gói: sau lượt A và sau lượt B.

## 3. Quyết định kiến trúc

- **Giữ mô hình hiện có.** Loader và action chạy phía server. Dữ liệu đi qua interface gateway kèm bản mock; component không gọi thẳng endpoint. Phiên đăng nhập vẫn dùng [mock-auth.server.ts](../../app/auth/mock-auth.server.ts).
- **Dữ liệu đăng ký.** Thêm `app/registration/` gồm `contracts.ts`, `gateway.server.ts` và `mock.server.ts`. Mock dùng chung kho sự kiện và phiên với `app/management/mock.server.ts`. Số `confirmed`, `waitlisted`, `attended`, `registrations` của phiên **được tính từ bản ghi đăng ký**, không lưu thành số riêng. Mọi quy tắc như nâng lượt chờ, thứ tự chờ hay hủy dây chuyền chỉ nằm trong mock (vai trò backend). Trình duyệt không tự tính.
- **Kiểu dữ liệu dự kiến** (cần đối chiếu JSON mẫu H6 của Tuấn): `RegistrationStatus` = `Confirmed | Waitlisted | Cancelled | Attended | Absent`; lượt đăng ký có `id, code (8 ký tự), status, waitlistPosition, registeredAt, checkInAt, source (Web | XmlImport)`; lượt cá nhân có thêm `canCancel, canFeedback`; chi tiết lượt có lịch sử `{ from, to, at, by, note }`, trong đó `by = "Hệ thống"` khi tự động.
- **Route mới**
  - `/events` và `/events/:eventId` dùng `app/layouts/public_layout.tsx`. Header có SEvent, Sự kiện, Đăng ký của tôi (khi là Participant), và Đăng nhập hoặc tên tài khoản kèm Đăng xuất. Khách xem được. Thay route `participant-home` đang dùng `role-home.tsx`.
  - `/me/registrations` dùng cùng layout, chỉ Participant.
  - Khách bấm đăng ký sẽ đi tới `/login?returnTo=/events/:id?session=<sid>`. Sau khi đăng nhập, trang đọc lại dữ liệu và làm nổi bật phiên đã chọn.
- **Organiser dùng sidebar như Admin** (mockup 4 và 5). Tách khung sidebar, rail và drawer trong `admin_layout.tsx` thành component dùng chung, Organiser dùng menu riêng ("Sự kiện của tôi").
- **Tab Đăng ký** trong chi tiết sự kiện, dùng chung cho Admin và Organiser. Đặt sau tab Staff, trước Lịch sử trạng thái. Trạng thái nằm trên URL: `tab=registrations&session=&view=all|waitlist&q=&status=&sort=&page=&reg=`. `reg` mở drawer chi tiết, loader tải `GET /registrations/{id}`.
- **Nhãn trạng thái lượt:** Đã xác nhận, Đang chờ (kèm "· số N"), Đã hủy, Có mặt, Vắng. Badge dùng chung trong `ManagementUI` hoặc `sharedcomponents`.

## 4. Gói việc

Mỗi gói ứng với 1 PR. Mục tiêu dưới khoảng 400 dòng, không tính test.

| Gói | Nội dung | Use case | Phụ thuộc |
| --- | --- | --- | --- |
| P3-0 | Contracts, kho đăng ký mock, quy tắc BR-22 → BR-27 (thứ tự kiểm tra, trùng lịch, đăng ký lại, nâng lượt chờ, hủy sự kiện), tính lại số đếm của phiên, seed Participant mẫu và lượt mẫu (có `K7M2QX9A`), unit test Vitest | Nền cho tất cả | – |
| P3-1 | `public_layout`, trang `/events`: thẻ 3/2/1 cột, tìm, lọc loại, khoảng ngày, sắp xếp, phân trang, trạng thái rỗng | PA-02 | P3-0 |
| P3-2 | `/events/:id`: thông tin, liên hệ, danh sách phiên, nút theo điều kiện, kết quả 201 Confirmed/Waitlisted, lỗi 409/422, luồng khách → đăng nhập → quay lại | PA-03, PA-04 | P3-1 |
| P3-3 | `/me/registrations`: thẻ lượt, mã cỡ 22–26 px, lọc và sắp xếp, dialog hủy ("Giữ đăng ký" / "Xác nhận hủy"), trạng thái rỗng | PA-05, PA-06 | P3-2 |
| P3-4 | Khung sidebar dùng chung; Organiser chuyển từ top bar sang sidebar | Đặc tả mục Organiser | – |
| P3-5 | Tab Đăng ký: chọn phiên, Tất cả lượt / Danh sách chờ, bảng có tìm, lọc, sắp xếp, phân trang, drawer chi tiết (rộng 460 px, toàn màn hình trên mobile) | OR-06, OR-07, OR-08 | P3-0, P3-4 |
| P3-6 | Nghiệm thu xuyên vai trò theo bảng "Các ca kiểm thử xuyên vai trò" của đặc tả; cập nhật checklist và nhật ký | Cả 8 | Tất cả |

Thứ tự chạy: P3-0 → P3-1 → P3-2 → P3-3 → P3-4 → P3-5 → P3-6. Chạy tuần tự để một Coding agent không đụng file của chính nó.

## 5. Mẫu brief cho Coding

```text
Gói: P3-x · <tên>
Đọc trước: docs/agent.md, file này, đặc tả Phase 3 (mục …), use case …
Phạm vi: <file được tạo/sửa>
Tiêu chí hoàn thành: <gạch đầu dòng lấy từ đặc tả và use case>
Ngoài phạm vi: <…>
Kết thúc: chạy đủ 5 lệnh check, không commit, báo cáo file đã đổi, quyết định, điểm lệch đặc tả.
```

## 6. Checklist cho Review

1. **Đúng đặc tả:** chữ hiển thị, bố cục so với mockup, luồng lỗi (409 ALREADY_REGISTERED, 409 SCHEDULE_CONFLICT có tên phiên, 422 REGISTRATION_CLOSED, 422 INVALID_STATE, 403, 404), tiêu chí chấp nhận của use case.
2. **Quy ước:** cấu trúc theo [agent.md](../agent.md) (route chỉ có meta/loader/action và trả về `Main`), dùng lại component sẵn có, không format lại file ngoài phạm vi.
3. **Trạng thái:** đang tải, rỗng, lỗi kèm "Thử lại" đúng vùng, đọc lại dữ liệu sau thao tác ghi, khóa nút khi đang gửi, bỏ kết quả về muộn.
4. **Truy cập:** một H1 mỗi trang, `aria-live` cho kết quả, modal và drawer giữ focus, Esc đóng và trả focus, control cao ≥ 44 px, trạng thái luôn có chữ.
5. **Responsive:** 3/2/1 cột; sidebar 240 px, rail 72 px, drawer dưới 768 px; bảng cuộn ngang trong vùng riêng.
6. **Bảo mật:** kiểm tra role và quyền sở hữu ở loader/action phía server (Participant chỉ thấy lượt của mình, Organiser chỉ thấy sự kiện của mình); không render HTML từ dữ liệu; `returnTo` chỉ nhận đường dẫn nội bộ; trang công khai không lộ sự kiện Draft/Cancelled.
7. **Nghiệp vụ:** trình duyệt không tự tính thứ tự chờ hay đôn người; giờ hiển thị theo Việt Nam.
8. **Chất lượng:** đủ 5 lệnh check xanh, logic mock có test, diff gọn.

## 7. Quyết định đã chốt (07/12)

- Phase 3 do Hiển phụ trách. Agent không tạo issue, PR hay push; chỉ code và chờ Hiển review từng gói.
- Giao diện bám đặc tả Giai đoạn 3. Organiser chuyển sang sidebar theo mockup 4 và 5 (P3-4).
- Chưa có JSON mẫu H6 cho endpoint #16, #17, #23, #35 → #40: mock theo use case, ghi phần cần xác nhận với backend.
- `main` đang đỏ `lint` (2 lỗi `react-hooks/purity` ở `EventDetailMain.tsx:31-32`) và `format:check` (45 file trên Windows; 13 file chỉ lệch do CRLF vì `core.autocrlf=true`, 32 file lệch thật và sẽ đỏ trên CI Linux). Không format lại hàng loạt file ngoài phạm vi. File mới phải qua Prettier và ESLint. Lỗi purity sửa trong P3-5 vì gói đó sửa `EventDetailMain.tsx`. Việc format toàn repo để Hiển quyết định riêng.
- Node local 22.19 thấp hơn yêu cầu ≥ 22.22 của react-router (chỉ cảnh báo; typecheck và build vẫn qua).

## Nhật ký

| Ngày | Gói | Kết quả |
| --- | --- | --- |
| 2026-12-07 | – | Lập kế hoạch từ đặc tả Phase 3 (chữ và 5 mockup) và kế hoạch triển khai. |
| 2026-12-07 | P3-0 | Coding xong vòng 1. Review vòng 1: Cần sửa, không Blocker; 1 Major (thiếu test quá hạn / phiên đã bắt đầu), Minor về mốc thời gian seed không nhất quán và test thiếu kiểm note. Chuyển sang P3-2: `route.server.ts` chưa trả `code` lỗi về UI; tên phiên trùng chỉ nằm trong `message` (đặc tả nói `detail`). |
| 2026-12-07 | P3-0 | Review vòng 2: Đạt. Còn 2 Minor để lại: test seed chưa bắt lượt vào hàng chờ khi phiên còn chỗ; một chú thích ở `management/mock.server.ts:182` bị dòng trống tách. Điều phối kiểm lại: lint chỉ còn 2 lỗi baseline, Prettier file mới sạch, typecheck/build xanh, test 21/21. Chạy app: Admin/Organiser/Participant đăng nhập đúng trang, Participant vào `/admin/users` → `/403`, người dùng 137, sự kiện 4 "2/2 · 3 chờ", sự kiện 1 "38/40 · 2 còn trống" và "30/30 · 2 chờ". **Chờ Hiển review.** |
| 2026-12-08 | P3-1 | `/events`, `public_layout`, `public.css`, `RegistrationBadge`, `mutate` trả `code`, `ActionDialog` thêm `dismiss`/`onFailure`. Review: 1 Major (ô Khoảng ngày thiếu nhãn nhìn thấy) → sửa bằng fieldset. Header 390px không lỗi (ảnh bị cắt do cách chụp). Minor để lại: `?sort=` sai lặp lỗi khi "Thử lại"; không kiểm `from` > `to`; "Xóa bộ lọc" hiện khi chỉ có `sort`/`page`; nhánh Participant thừa trong `role-home.tsx`. |
| 2026-12-08 | P3-2 | `/events/:eventId`, đăng ký từng phiên bằng fetcher riêng. Review: Đạt. Điều phối nâng 2 điểm lên Major theo đặc tả: lỗi mạng khi gửi phải báo tại thẻ phiên (không thay cả trang) và khóa nút tới khi đọc lại xong. Minor để lại: action không kiểm phiên thuộc sự kiện trên URL (gateway vẫn kiểm đủ luật); không có JS thì không hiện kết quả; `returnTo` của khách không mang `list`; địa điểm seed khác mockup. |
| 2026-12-08 | P3-3 | `/me/registrations`, dialog hủy. Review: Đạt. Minor: focus rơi về `body` sau khi hủy (giao sửa nếu vài dòng); thông báo cũ còn lại khi đổi bộ lọc. |
| 2026-12-08 | Lượt A | Đã sửa hết các điểm review: fieldset "Khoảng ngày" có nhãn Từ/Đến; `clientAction` báo lỗi mạng tại thẻ phiên và khóa nút tới khi đọc lại xong; focus chuyển về vùng kết quả. Điều phối kiểm lại: lint chỉ còn 2 lỗi baseline, Prettier file mới sạch, typecheck/test 21/21/build xanh. Chạy luồng đầu–cuối bằng HTTP: khách thấy sự kiện 1, 4, 6, 7; `/events/2` → 404; `/me/registrations` của khách → đăng nhập. Phiên 100: 38 → 40/40 sau 2 lượt Confirmed, lượt thứ 3 vào chờ số 1, đăng ký lặp → 409. Người khác hủy hộ → 403; chủ lượt hủy → 200, hủy lại → 422; người chờ số 1 tự lên Confirmed, Admin thấy "40/40 · 0 chờ". **Chờ Hiển review lượt A.** |
| 2026-12-08 | Đối chiếu đặc tả | Hiển yêu cầu mọi bước bám sát đặc tả Phase 3 và tự review toàn bộ khi xong. Đọc lại đặc tả từng dòng, thêm gói **P3-5b**: nút "Làm mới" và đọc lại khi quay về tab (dòng 70); drawer chi tiết dùng chung, mở được từ `/me/registrations` (dòng 37, 90); thẻ `/events` hiện khoảng thời gian và hiện cả nhãn trạng thái lẫn số chỗ (dòng 6); 409 ALREADY_REGISTERED đưa focus tới "Đăng ký của tôi" (dòng 76). Từ đây Review xếp mọi chỗ lệch đặc tả là Major. |
| 2026-12-08 | P3-4 | `ManagementShell` dùng chung; Organiser dùng sidebar (240px, rail 72px, drawer dưới 768px), chân sidebar có họ tên, "Organiser", Đăng xuất. Review: Đạt, Admin không đổi hành vi. Minor: `navLabel` đổi thành "Menu Organiser" (gộp vào P3-5b). Lệch mockup có lý do: thêm họ tên và Đăng xuất ở chân (FR-CM-02), icon menu (rail chỉ hiện icon). |
| 2026-12-08 03:30 | Tạm dừng | Hiển cho tạm dừng vì sắp hết token. Coding agent bị dừng **giữa P3-5** (đang thêm CSS cho tab Đăng ký; typecheck lúc dừng sạch). Working tree chứa P3-5 dở dang. Chưa làm: hoàn tất P3-5 → P3-5b → review → P3-6 nghiệm thu → tự review đối chiếu đặc tả. Lịch tự chạy tiếp lúc 07:03 (08/12). Đã tắt các dev server 5197/5198/5199. |
| 2026-12-08 07:03 | Tiếp tục | Lịch tự chạy tiếp. Coding hoàn tất P3-5 từ chỗ dừng. |
| 2026-12-08 | P3-5 | Tab Đăng ký, drawer `RegistrationDrawer` dùng chung, Danh sách chờ; `canPublish`/`canComplete` chuyển vào loader nên **lint toàn repo xanh**. Review: 2 Major — lỗi tải tab làm hỏng cả trang (đặc tả dòng 76), nút "Lọc" không có trong mockup 4 (Điều phối mở rộng sang `/events` vì mockup 1 cũng không có). Đã sửa cùng P3-5b. |
| 2026-12-08 | P3-5b | Nút Làm mới + đọc lại khi quay về tab; drawer mở từ `/me/registrations`; thẻ `/events` hiện khoảng thời gian, nhãn trạng thái và số chỗ; 409 đưa focus tới "Đăng ký của tôi"; "Menu Organiser". Review: Đạt. Minor để lại: tab chỉ bắt `ManagementError`; drawer Participant hiện tên người đổi trạng thái (cần backend xác nhận); ảnh `P3-5b-my-drawer-1440` chụp trước khi bỏ nút Lọc. |
| 2026-12-08 | P3-6 | Nghiệm thu HTTP bằng `acceptance.mjs` trên seed sạch: **31/31 PASS**, phủ bảng ca kiểm thử xuyên vai trò (dòng 80–89) và các luồng đồng bộ (dòng 62–69). Ca "hủy sau khi phiên bắt đầu" kiểm bằng unit test. |
| 2026-12-08 | Tự review | Lint toàn repo, typecheck, 24/24 test, build xanh; Prettier file mới sạch. Lập [bảng đối chiếu đặc tả](./phase-3-doi-chieu-dac-ta.md): mọi yêu cầu Đạt, trừ "Đánh giá" (FR-PA-07, Giai đoạn 5), kênh cập nhật trực tiếp (dự án chưa có) và đối chiếu response thật (chờ H6). Cập nhật `ke-hoach-trien-khai.md`, `lich-su-trien-khai.md`. **Phase 3 xong ở mức mock, chờ Hiển review và commit.** |
| 2026-12-08 | Vận hành | Playwright MCP dùng chung một trình duyệt: chỉ Coding được dùng. Review kiểm bằng curl và `git archive` của snapshot. Dev server nạp lại khi Coding sửa file nên phiên đăng nhập mock bị mất giữa chừng. |
| 2026-12-07 | Baseline | Chạy check trên `main` (`037dbd0`), Node 22.19: `lint` đỏ (2 lỗi purity), `format:check` đỏ (45 file), `typecheck` xanh, `test` xanh (chưa có test), `build` xanh. |

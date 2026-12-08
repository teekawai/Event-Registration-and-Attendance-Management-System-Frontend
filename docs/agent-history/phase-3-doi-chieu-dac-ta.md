# Phase 3 · Đối chiếu đặc tả giao diện

Đối chiếu từng yêu cầu trong [đặc tả Giai đoạn 3](../interfaces-design/SEvent-Giai-doan-3-Dang-ky-phien-va-danh-sach-cho.docx) với bản cài đặt (working tree 08/12/2026, dữ liệu mock). Số dòng theo bản trích chữ của đặc tả. Bằng chứng gồm:

- **NT**: script nghiệm thu HTTP chạy trên dev server với seed sạch, kết quả **31/31 PASS**.
- **RV**: review độc lập theo snapshot từng gói.
- **Ảnh**: chụp bằng Playwright ở 1440, 1024 và 390 px, so với 5 mockup.
- **UT**: unit test Vitest, 24/24.

## Trang Sự kiện · FR-PA-02

| Dòng | Yêu cầu | Kết quả | Bằng chứng |
| --- | --- | --- | --- |
| 6 | Chỉ sự kiện Published, RegistrationClosed, Completed | Đạt | NT: `?status=Draft` vẫn chỉ trả 1, 4, 6, 7 |
| 6 | Thẻ dẫn tới `/events/:id`, hiện tên, loại, đơn vị, khoảng thời gian, số chỗ còn | Đạt | Ảnh P3-5b-events. Khoảng thời gian: cùng ngày `dd/MM/yyyy`, khác ngày `dd/MM – dd/MM/yyyy` (UT `format.test.ts`) |
| 6 | Đã đóng đăng ký / hoàn tất: hiện nhãn trạng thái | Đạt | Nhãn cạnh pill loại, số chỗ vẫn hiện |
| 7 | Tìm `q`, lọc `categoryId`, `from`/`to` theo ngày bắt đầu giờ VN, sort `startAt`/`name`/`createdAt`, phân trang | Đạt | RV P3-1. Nhóm "Khoảng ngày" có nhãn Từ/Đến. Sort lạ dùng mặc định |
| 7 | Nạp danh mục từ GET /categories | Đạt | `publicCategories()` |
| 7 | Đổi bộ lọc về trang đầu; quay lại danh sách giữ điều kiện cũ | Đạt | Form GET không mang `page`; thẻ mang `?list=` |
| 7 | Rỗng: "Không tìm thấy sự kiện" + "Xóa bộ lọc" | Đạt | RV P3-1 |
| Mockup 1 | Thanh lọc: ô tìm, Loại sự kiện, Khoảng ngày, Sắp xếp; không có nút Lọc | Đạt | Ảnh P3-5b-events-1440 |

## Điều hướng theo vai trò

| Dòng | Yêu cầu | Kết quả | Bằng chứng |
| --- | --- | --- | --- |
| 12 | Khách: header gọn SEvent, Sự kiện, Đăng nhập | Đạt | Ảnh P3-1/P3-5b |
| 12 | Chọn phiên → đăng nhập → quay lại sự kiện và phiên vừa chọn | Đạt | NT: liên kết `returnTo=/events/1?session=100`; trang cuộn, làm nổi bật và đưa focus vào phiên |
| 14 | Participant: Sự kiện → Chi tiết → Đăng ký / Vào danh sách chờ; mục Đăng ký của tôi → `/me/registrations` | Đạt | Ảnh P3-2, P3-3 |
| 16 | Organiser: sidebar trái → Sự kiện của tôi → chi tiết → tab Đăng ký → chọn phiên | Đạt | Ảnh P3-4, P3-5 |

## Chi tiết sự kiện và đăng ký · FR-PA-03, FR-PA-04

| Dòng | Yêu cầu | Kết quả | Bằng chứng |
| --- | --- | --- | --- |
| 18 | Nút chính báo trước kết quả dựa trên số chỗ ("Đăng ký" / "Vào danh sách chờ") | Đạt | Ảnh P3-2 |
| 20 | Tên, mô tả, loại, đơn vị, họ tên/SĐT/email liên hệ, giờ bắt đầu/kết thúc, hạn đăng ký | Đạt | Ảnh P3-2. Khối thông tin không có trong mockup 2 nhưng đặc tả yêu cầu |
| 20 | Mỗi phiên: tiêu đề, giờ, địa điểm, diễn giả, số chỗ còn, số người chờ | Đạt | Ảnh P3-2 |
| 20 | 404 cho Draft, Cancelled, ID không tồn tại: "Không tìm thấy sự kiện" + đường về `/events` | Đạt | NT: `/events/2`, `/events/5` → 404 |
| 24 | Khách: "Đăng nhập để đăng ký"; phiên đầy ghi rõ sẽ vào danh sách chờ; sau đăng nhập đọc lại dữ liệu | Đạt | NT, RV P3-2 |
| 26 | Còn chỗ "Đăng ký", hết chỗ "Vào danh sách chờ"; khóa nút của phiên khi gửi | Đạt | Mỗi phiên dùng fetcher riêng |
| 28 | 201 Confirmed: "Đã xác nhận" + tên phiên + mã 8 ký tự + liên kết Đăng ký của tôi; đọc lại dữ liệu | Đạt | RV P3-2; kết quả hiện tại thẻ phiên, đọc qua `aria-live` |
| 30 | 201 Waitlisted: "Bạn ở danh sách chờ, số thứ tự N", vị trí từ API, theo kết quả thực tế | Đạt | NT: người đến sau vào chờ số 1 |
| 32 | Đóng / quá hạn / đã bắt đầu: vô hiệu nút, ghi lý do tại phiên; 422 REGISTRATION_CLOSED → làm mới phiên | Đạt | RV P3-2, UT |

## Đăng ký của tôi và hủy lượt · FR-PA-05, FR-PA-06

| Dòng | Yêu cầu | Kết quả | Bằng chứng |
| --- | --- | --- | --- |
| 36 | Tất cả lượt của mình, kể cả sự kiện đã hủy; lọc status, eventId; sort sessionStartAt / registeredAt | Đạt | NT (OR-08: lượt của sự kiện bị hủy vẫn hiện "Đã hủy") |
| 36 | Thẻ: sự kiện, phiên, thời gian, địa điểm, trạng thái, mã 8 ký tự cỡ 22–26 px; Waitlisted ghi vị trí; nhãn Đã xác nhận / Đang chờ / Đã hủy / Có mặt / Vắng | Đạt | Ảnh P3-3 (mã 24 px) |
| 37 | Chưa có lượt: "Bạn chưa đăng ký phiên nào" + "Khám phá sự kiện"; lọc không khớp cho xóa lọc | Đạt | RV P3-3 |
| 37 | Mở chi tiết lượt của mình qua GET /registrations/{id} | Đạt | P3-5b: mã mở drawer dùng chung; NT: mở lượt người khác → 403, không lộ dữ liệu |
| 37 | "Đánh giá" theo canFeedback khi FR-PA-07 đã tích hợp | Chưa áp dụng | FR-PA-07 thuộc Giai đoạn 5 |
| 39 | "Hủy lượt" chỉ khi canCancel; dialog nêu tên phiên, thời gian, hệ quả; nút mặc định "Giữ đăng ký", nút nguy hiểm "Xác nhận hủy" | Đạt | Ảnh P3-3 dialog; focus mặc định ở "Giữ đăng ký" |
| 40 | Thành công: đóng dialog, đọc lại, giữ bản ghi Đã hủy; đăng ký lại tạo lượt mới, xếp cuối hàng; 403 báo thiếu quyền; 422 nêu lý do và tải lại | Đạt | NT: hủy hộ 403, hủy lại 422; UT: đăng ký lại tạo lượt mới |

## Organiser · FR-OR-06, FR-OR-07, FR-OR-08

| Dòng | Yêu cầu | Kết quả | Bằng chứng |
| --- | --- | --- | --- |
| 44 | Sidebar trái như Admin, menu Organiser | Đạt | P3-4, RV: 240 px / rail 72 px / drawer |
| 44 | Hiển thị phiên đang chọn ở đầu tab; đổi phiên → trang đầu, đóng chi tiết cũ; chưa có phiên → "Sự kiện chưa có phiên" | Đạt | RV P3-5 |
| 44 | `q` (tên, email, một phần mã), status, sort registeredAt/fullName/checkInAt, phân trang | Đạt | NT: "K7M2" thấy K7M2QX9A |
| 45 | Cột mã, họ tên, email, trạng thái, đăng ký lúc, check-in ("—"); Waitlisted có vị trí; mã mở drawer; bấm hàng hoặc bàn phím mở cùng lượt | Đạt | Ảnh P3-5; NT: lọc Waitlisted đều có vị trí |
| Mockup 4 | Thanh lọc chỉ có ô tìm + Trạng thái, không nút Lọc; ô tìm rộng | Đạt | Sửa sau review P3-5 |
| 50 | Drawer: tiêu đề, mã, trạng thái, nút Đóng; ~460 px desktop, toàn màn hình mobile; giữ danh sách, bộ lọc, vị trí cuộn | Đạt | Ảnh P3-5-drawer-1440/390 |
| 52 | Người đăng ký, email, phiên, sự kiện, nguồn Web / XmlImport | Đạt | Ảnh P3-5, P3-5b-my-drawer |
| 54 | Lịch sử mới nhất ở trên; thời điểm, trước → sau, người đổi, ghi chú; lượt được đôn có "Hệ thống", "Tự động xác nhận từ danh sách chờ" | Đạt | NT |
| 56 | 403 ngoài quyền, 404 không tồn tại, lỗi hiện trong drawer, không giữ dữ liệu cũ; Esc/Đóng trả focus về mã | Đạt | RV P3-5; NT: Organiser khác → /403 |
| 59 | "Danh sách chờ" giữ phiên; thứ tự 1, 2, 3; toàn bộ, không phân trang; chỉ xem; rỗng "Danh sách chờ trống" | Đạt | Ảnh P3-5-waitlist; NT |

## Đồng bộ giữa các màn

| Dòng | Yêu cầu | Kết quả | Bằng chứng |
| --- | --- | --- | --- |
| 63 | Người có chỗ hủy: B lên Confirmed, C thành số 1, phiên vẫn hết chỗ, lịch sử B ghi "Hệ thống" | Đạt | NT PA-05, OR-07; UT |
| 65 | Người chờ hủy: người sau tiến một vị trí, không ai được xác nhận | Đạt | NT: phiên 101 vẫn hết chỗ, còn 1 người chờ |
| 67 | Tăng sức chứa: xét người chờ theo thứ tự; đọc lại số chỗ, hàng chờ, lịch sử | Đạt | NT OR-08 |
| 69 | Hủy sự kiện: lượt Confirmed/Waitlisted → Cancelled; bỏ khỏi danh sách công khai; URL 404; lượt cá nhân "Đã hủy"; Organiser thấy trạng thái và lịch sử | Đạt | NT OR-08 |
| 70 | Sau mutation nạp lại vùng đang mở, vùng khác nạp khi truy cập | Đạt | Loader React Router chạy lại sau action và khi điều hướng |
| 70 | Đọc lại khi quay về tab và qua nút "Làm mới" | Đạt | P3-5b: `RefreshButton` + `visibilitychange` trên `/events/:id`, `/me/registrations`, tab Đăng ký; không gọi dồn |
| 70 | Kênh cập nhật trực tiếp nếu dự án đã có | Không áp dụng | Dự án chưa có kênh này |
| 70 | Không tự tính số thứ tự hay đôn người trên trình duyệt | Đạt | Mọi vị trí và trạng thái lấy từ gateway |

## Quy ước giao diện, lỗi và tích hợp

| Dòng | Yêu cầu | Kết quả | Bằng chứng |
| --- | --- | --- | --- |
| 73 | Inter; màu #4038EB / #312BC2 / #6557C9 / #F2F0FF / #F8F8FB; chữ #18181B / #5B606D; lỗi #B42318 / #FFF1F0; badge chờ hổ phách đậm, xác nhận xanh lá đậm; H1 32/40, thân 16/24, control ≥ 44 px, bo 8 px, focus 2 px | Đạt | `management.css` (`--mg-*`, `.pb-shell`), `public.css`; ảnh |
| 74 | Danh mục 3 / 2 / 1 cột | Đạt | Ảnh P3-1 ở 1440/1024/390 |
| 74 | Organiser 240 px; 768–1199 px còn 72 px; dưới 768 px drawer từ trái | Đạt | Ảnh P3-4 |
| 74 | Mobile đưa thao tác xuống dưới thông tin phiên; bảng cuộn ngang cục bộ; `aria-live`; modal giữ focus; giờ Việt Nam | Đạt | Ảnh P3-2-390; `.mg-table`; `<dialog showModal>` |
| 76 | 409 ALREADY_REGISTERED: "Bạn đã đăng ký phiên này", mở Đăng ký của tôi | Đạt | NT; nút "Đăng ký của tôi" nhận focus |
| 76 | 409 SCHEDULE_CONFLICT: hiện tên phiên trùng | Đạt | NT: thông báo có "Thiết kế sản phẩm". Mock để tên trong `message`; cần backend xác nhận trường `detail` |
| 76 | Lỗi mạng sau khi gửi: đọc lại trước khi cho gửi lại | Đạt | `clientAction` báo lỗi tại thẻ phiên, khóa nút tới khi đọc lại xong |
| 76 | Lỗi tải dữ liệu: "Thử lại" đúng vùng | Đạt | `RouteError` theo route; tab Đăng ký tự hiện lỗi trong tab |
| 76 | Đổi phiên hoặc bộ lọc nhanh: bỏ kết quả về muộn | Đạt | Điều hướng React Router hủy lần tải trước |
| 90 | Chia sẻ component Badge trạng thái, thẻ phiên, drawer chi tiết | Đạt | `RegistrationBadge` và `RegistrationDrawer` dùng ở cả Participant và Organiser. `SessionCard` riêng cho trang công khai vì màn Organiser dùng bảng |
| 90 | Đối chiếu tên trường response thực tế trước khi nối dữ liệu | Còn chờ | Chưa có JSON mẫu H6; xem mục cần backend xác nhận |

## Các ca kiểm thử xuyên vai trò (dòng 80–89)

| Use case | Ca kiểm thử | Kết quả |
| --- | --- | --- |
| PA-02 / PA-03 | Khách lọc Draft chỉ thấy sự kiện công khai; URL sự kiện hủy → 404; phiên đã chiếm gần hết hiện "Còn 2 chỗ" | PASS |
| PA-04 | Hai người lấy chỗ cuối → một Confirmed, một Waitlisted số 1; đăng ký lại → 409; trùng 08:30–10:00 với 08:00–09:30 → hiện tên phiên xung đột | PASS (mock xử lý tuần tự; tranh chấp đồng thời thật do backend khóa hàng) |
| PA-05 / PA-06 | Hủy người Confirmed → người đầu hàng nhận chỗ, lượt cũ Đã hủy; hủy người chờ → chỉ đổi thứ tự; phiên đã bắt đầu → từ chối hủy | PASS (ca cuối kiểm bằng UT) |
| OR-06 / OR-07 | Tìm "K7M2" thấy K7M2QX9A; lọc Waitlisted thấy vị trí; mã được đôn có lịch sử "Hệ thống"; lượt ngoài quyền → 403 | PASS |
| OR-08 | Hàng 3 người, tăng sức chứa thêm 1 → người đầu xác nhận, 2 và 3 thành 1 và 2; hủy sự kiện → hàng chờ trống, màn cá nhân vẫn thấy Đã hủy | PASS |

## Lệch mockup có lý do

- Trang chi tiết sự kiện có thêm khối thông tin (thời gian, đơn vị, liên hệ, mô tả) vì đặc tả dòng 20 yêu cầu.
- Kết quả đăng ký hiện tại thẻ phiên và đọc qua `aria-live`, thay cho toast/modal.
- Header Participant hiện họ tên kèm Đăng xuất thay cho chữ "Participant". Chân sidebar Organiser có thêm họ tên và Đăng xuất (FR-CM-02).
- Mục menu sidebar có icon vì rail 72 px chỉ hiện được icon, theo "giữ sidebar như Admin".
- Sự kiện đã hoàn tất vẫn hiện "Còn N chỗ" vì đặc tả dòng 6 yêu cầu hiện cả nhãn lẫn số chỗ.
- Tên địa điểm trong seed khác mockup ("Phòng sáng tạo" thay cho "Phòng A/B"). Mockup ghi rõ là dữ liệu minh họa.

## Cần backend xác nhận trước khi nối API

- Tên trường DTO và mã lỗi `REGISTRATION_CLOSED`, `ALREADY_REGISTERED`, `SCHEDULE_CONFLICT`, `INVALID_STATE`. Tên phiên trùng nằm ở `detail` hay `message`.
- Bảng ký tự mã đăng ký (BR-26). Kiểm tra trùng giờ có tính lượt Attended không.
- `sort` không hợp lệ: mock dùng mặc định, backend có thể trả 400, nên route cần chuẩn hóa trước khi gọi.
- Trang công khai bỏ qua tham số `status`.
- Quyền đọc danh sách đăng ký của Staff/Speaker (Phase 4). `canFeedback` hiện tạm theo Attended.
- Drawer của Participant hiện tên người đổi trạng thái trong lịch sử, có thể là họ tên Staff/Organiser khi check-in. Cần chốt có được hiện cho Participant không, hay chỉ hiện "Ban tổ chức".
- Tab Đăng ký mới bắt `ManagementError`. Khi nối API thật cần ánh xạ lỗi mạng/5xx sang `ManagementError` trong adapter để lỗi vẫn hiện trong tab.

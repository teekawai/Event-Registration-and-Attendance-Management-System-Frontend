# Lịch sử làm việc SEvent

Tài liệu này ghi lại các thay đổi đã thực hiện và kết quả kiểm tra. Xem [kế hoạch triển khai](../ke-hoach-trien-khai.md) để theo dõi checklist theo mã use case.

## Lập kế hoạch

- Đọc 42 [use case](../use-cases) và chia backlog frontend thành 6 giai đoạn theo thứ tự phụ thuộc.
- Đọc [schema PostgreSQL thiết kế](../sevent_schema.sql) để đối chiếu quan hệ sự kiện, phiên, phân công và đăng ký. Schema SQL là bản thiết kế. Database thực tế dùng EF Core migrations.
- Tạo kế hoạch triển khai có checklist, mốc nghiệm thu và hướng dẫn bàn giao.

## Phase 1 · Xác thực mock

- Triển khai `/login` theo [thiết kế đăng nhập](../interfaces-design/SEvent-Dac-ta-giao-dien-dang-nhap.docx) và `/register` để tạo tài khoản Participant. Đăng ký thành công tự đăng nhập và mở `/events`.
- Thêm phiên mock bằng cookie HttpOnly, mô phỏng gia hạn phiên, đăng xuất, chuyển hướng theo vai trò và trang `/403`. Khách mở URL được bảo vệ sẽ quay lại URL hợp lệ sau khi đăng nhập.
- Phần xác thực mock nằm tại [mock-auth.server.ts](../../app/auth/mock-auth.server.ts).

## Phase 2 · Quản trị sự kiện mock

- Triển khai giao diện Admin theo [thiết kế Admin](../interfaces-design/SEvent-Dac-ta-giao-dien-Admin.docx). Có danh sách, bộ lọc và phân trang, tạo Organiser, quản lý loại sự kiện và địa điểm, tạo bản nháp, đổi Organiser, chuyển trạng thái và xem lịch sử.
- Tạo danh sách sự kiện của Organiser và dùng chung chi tiết với Admin. Bổ sung quản lý phiên, kiểm tra trùng lịch địa điểm và phân công Staff hoặc Speaker. Tài khoản được gán có thể đăng nhập và xem danh sách phiên được phân công.
- Tách dữ liệu và lỗi nghiệp vụ qua [ManagementGateway](../../app/management/contracts.ts). [gateway.server.ts](../../app/management/gateway.server.ts) chọn nguồn dữ liệu và [mock.server.ts](../../app/management/mock.server.ts) chứa dữ liệu và quy tắc mock.
- Đã chạy `npm run typecheck`, `npm run build` và kiểm tra HTTP các luồng chính, gồm đăng nhập, đăng ký, phân quyền, tạo bản nháp, đổi Organiser, chặn trùng lịch và gỡ phân công. Kiểm tra trực quan trên trình duyệt còn chờ vì môi trường kiểm thử không kết nối được trình duyệt.

## Phase 3 · Đăng ký phiên và danh sách chờ mock

- Triển khai theo [đặc tả Giai đoạn 3](../interfaces-design/SEvent-Giai-doan-3-Dang-ky-phien-va-danh-sach-cho.docx), chia 7 gói và chạy bằng ba vai trò Điều phối, Coding, Review. Chi tiết trong [kế hoạch multi-agent](./phase-3-ke-hoach-multi-agent.md).
- Tầng dữ liệu: [RegistrationGateway](../../app/registration/contracts.ts) với mock đóng vai backend. Số chỗ của phiên tính từ bản ghi đăng ký. Mock xử lý BR-22 theo thứ tự, mã 8 ký tự, thứ tự chờ tính khi đọc, tự nâng lượt chờ khi hủy hoặc tăng sức chứa, hủy dây chuyền khi hủy sự kiện.
- Màn hình: `/events`, `/events/:id`, `/me/registrations` trong layout công khai; tab Đăng ký kèm drawer Chi tiết đăng ký và Danh sách chờ trong chi tiết sự kiện của Admin và Organiser. Organiser chuyển sang sidebar dùng chung với Admin (`ManagementShell`). Có nút Làm mới và tự đọc lại khi quay về tab.
- Đã sửa 2 lỗi lint `react-hooks/purity` có sẵn ở `EventDetailMain.tsx`. `npm run lint` toàn repo xanh, typecheck, 24 unit test và build xanh. 32 file cũ vẫn lệch Prettier như trước Phase 3.
- Nghiệm thu HTTP trên seed sạch: 31/31 ca, gồm toàn bộ bảng ca kiểm thử xuyên vai trò. Từng yêu cầu của đặc tả được đối chiếu trong [bảng đối chiếu](./phase-3-doi-chieu-dac-ta.md).

## 2026-12-12 · Phase 4

- Thay danh sách phiên cơ bản bằng màn Staff và Speaker có layout theo vai trò, danh sách phiên và chi tiết. Staff check-in, chốt vắng và sửa nhầm vắng. Speaker xem bảng và số liệu ở chế độ chỉ đọc.
- [AttendanceGateway](../../app/attendance/contracts.ts) cô lập adapter. Mock dùng lại truy vấn #38, ghi nhận qua kho dữ liệu Phase 3 và kiểm tra phân công ở từng thao tác.
- Lint, typecheck, build và 29 test đã qua. Kiểm tra HTTP xác nhận Participant đăng ký, Staff check-in và cả Speaker lẫn Participant đều thấy trạng thái Có mặt. Kiểm tra trực quan trên trình duyệt còn chờ.
- [Các điểm cần thống nhất với backend](../can_trao_doi_voi_backend.md) ghi giả định của mock và các câu hỏi về API, đặc biệt ngoại lệ sửa nhầm vắng sau giờ kết thúc.

## 2026-12-12 · Phase 5

- Participant gửi đánh giá một lần từ Đăng ký của tôi. Speaker xem phản hồi ẩn danh tại phiên được gán. Admin và Organiser xem đánh giá, xét điều kiện và cấp hàng loạt tại chi tiết sự kiện.
- Thêm `/me/certificates` và `/certificates/:certificateId` với quyền theo vai trò, mẫu in A4 ngang và nút In / Lưu PDF. Adapter nằm ở [outcomes/gateway.server.ts](../../app/outcomes/gateway.server.ts).
- Lint, typecheck, build và 33 test đã qua. Kiểm tra HTTP xác nhận gửi một lần, Speaker ẩn danh, cấp toàn sự kiện và từ chối mở chứng nhận của người khác. Còn kiểm tra trực quan bản in và mobile trên trình duyệt.
- [Trao đổi với backend](../can_trao_doi_voi_backend.md) ghi giả định mock và các câu hỏi về ngưỡng đủ điều kiện, mất kết nối khi gửi đánh giá và dữ liệu bản in.

## 2026-12-13 · Phase 6

- Triển khai `/admin/dashboard` và tab Thống kê của sự kiện. Bảng, KPI, biểu đồ, chi tiết và file CSV/XML dùng cùng phạm vi và bộ lọc. CSV ghi BOM UTF-8.
- Tab XML của Admin và Organiser tải XSD, xuất đăng ký đủ năm trạng thái và nhập XML. Mock dùng parser từ chối DTD, tách kiểm tra cấu trúc và nghiệp vụ, dùng chung kho đăng ký với các giai đoạn trước.
- [Gateway báo cáo](../../app/reports/gateway.server.ts) cô lập dữ liệu và quyền theo sự kiện. [Trao đổi với backend](../can_trao_doi_voi_backend.md) ghi rõ các giả định về KPI, schema, quy tắc nhập và onboarding.
- Lint, typecheck, build và 38 test đã qua. Kiểm tra HTTP xác nhận phân quyền, chi tiết, BOM CSV và số liệu tăng sau khi nhập. XML sự kiện rỗng và có đăng ký đều hợp lệ với XSD mock qua trình kiểm tra .NET. Còn đối chiếu dữ liệu và schema thật, giao diện mobile và mở CSV trong Excel.

## 2026-12-14 · Tích hợp backend thật

- Theo [hướng dẫn tích hợp backend](../huong-dan-tich-hop-backend.md) trên nhánh `feat/25-backend-integration`, dựng từ nhánh của PR #28. Quy trình Điều phối, Coding, Review như Phase 3; từ lượt sửa thứ hai, Coding chạy Sonnet và Điều phối tự review theo tài liệu.
- Nền (B-0): `app/api/` gồm cấu hình `SEVENT_DATA_MODE`/`SEVENT_API_URL`, HTTP client đọc ProblemDetails và phân trang (api-contract mục 1.4–1.5), timeout 10 giây báo `NETWORK_ERROR`. [session.server.ts](../../app/auth/session.server.ts) giữ token trong cookie HttpOnly phía server, middleware ở `root.tsx` tự refresh theo BR-03, hỗ trợ nhiều role (A1, FR-CM-05) và mã kích hoạt khi đăng ký (FR-PA-01, BR-08). Khi API mất kết nối, trang công khai vẫn hiện và trang cần đăng nhập trả 503 có thông báo.
- Adapter (B-1…B-4): `api.server.ts` trong `management`, `registration`, `attendance`, `outcomes`, `reports`; factory `gateway.server.ts` chọn API hoặc mock. Mock báo cáo tách sang `app/reports/mock.server.ts`. Mock chứng nhận theo BR-34, số lượt của Speaker theo FR-SP-01, bảng báo cáo theo report-spec.
- Thay đổi giao diện khi nối API. Không thêm route hay màn hình mới; chỉ sửa màn hình đã có ở những chỗ contract thật khác bản mock:
  - Gán Staff/Speaker ở chi tiết sự kiện: chế độ API bỏ ô mật khẩu, tài khoản mới được tạo ở trạng thái chưa kích hoạt và Organiser nhận mã kích hoạt kèm hướng dẫn, chỉ một lần (A4, BR-07, BR-08, FR-OR-04 bước 4, FR-OR-05; #28, #31 không có trường mật khẩu). Chế độ mock vẫn theo luật cũ: giữ ô mật khẩu, tài khoản tạo xong đăng nhập được ngay, chưa theo [FR-OR-04](../use-cases/FR-OR-04-quan-ly-staff.md) và [FR-OR-05](../use-cases/FR-OR-05-quan-ly-speaker.md) bản đồng bộ ngày 13/12 (PR #26).
  - Đăng ký tài khoản: ô "Mã kích hoạt" hiện khi API báo lỗi ở `activationCode` (FR-PA-01 3b, BR-08).
  - Menu và điều hướng gộp mục của mọi role người dùng có (A1, FR-CM-05). Đăng nhập báo "Phiên đăng nhập đã hết hạn" khi bị chuyển về `/login` (FR-CM-02).
  - Người dùng (Admin): cột vai trò hiện mọi role, thêm cột "Kích hoạt" (FR-AD-01).
  - Địa điểm: bỏ sắp xếp theo địa chỉ vì #11 chỉ sắp theo `name`, `capacity`, `createdAt` (FR-AD-05).
  - Phiên điểm danh: thẻ có mặt / vắng / chưa điểm danh lấy từ #33; phiên của Speaker không có thẻ này (FR-ST-01, FR-SP-01).
  - Chứng nhận: cột "Phiên có mặt" chỉ hiện số phiên có mặt vì #46 không có tổng số phiên (FR-OR-10).
  - Thống kê: 8 KPI, cột sức chứa, tỷ lệ, điểm TB, chứng nhận; tỷ lệ 0–1 hiện dạng %, mẫu số 0 hiện "–" (FR-AD-08, report-spec mục 3–4).
  - Tab XML: nút chép email và mã kích hoạt, hỏi trước khi bỏ danh sách mã, cảnh báo khi rời trang lúc còn mã (FR-OR-14 bước 5, BR-08).
  - Check-in, chốt điểm danh, gửi đánh giá và nhập XML: mất kết nối thì báo kết quả chưa xác định, yêu cầu tải lại trước khi gửi lại (hướng dẫn tích hợp mục 3).
  - Kết quả đăng ký phiên ẩn tên phiên khi không đọc được tên từ #39 (#35 không trả tên phiên).
- Kiểm tra: lint, typecheck, 187 test, build đều xanh. Mỗi gói được review theo use case và DTO thật của backend. Nghiệm thu end-to-end 12/12 bước với backend Docker trên máy: Admin tạo sự kiện, Organiser tạo phiên và phân công (có mã kích hoạt), Participant đăng ký, kích hoạt Staff mới, Staff check-in/chốt/sửa nhầm vắng, Speaker xem chỉ đọc, đánh giá, cấp và in chứng nhận, thống kê khớp #53, xuất CSV/XML/XSD, kiểm tra quyền, bản production và chế độ mock.
- Sửa sau khi đối chiếu lại tài liệu:
  - Bản production thiếu `SEVENT_API_URL` báo lỗi cấu hình thay vì chạy dữ liệu mẫu ([issue #25](https://github.com/teekawai/Event-Registration-and-Attendance-Management-System-Frontend/issues/25)). Muốn chạy mock trên bản build thì đặt `SEVENT_DATA_MODE=mock`, kèm `SEVENT_ENABLE_MOCK_AUTH=true` để đăng nhập.
  - Cookie phiên có cờ `Secure` khi request đến qua HTTPS, kể cả qua proxy đặt `X-Forwarded-Proto`.
  - Adapter đánh giá và chứng nhận bỏ tham số lọc không hợp lệ (api-contract mục 1.5).
  - Mock đếm số sự kiện của loại chỉ tính sự kiện công khai (FR-AD-04).
  - Lint, typecheck, 192 test, build và Prettier trên các file đã sửa đều xanh.
- Còn lại: nghiệm thu trên URL deploy, nhập XML lỗi và mất mạng trên trình duyệt (mới có unit test và kiểm tra trực tiếp adapter), giao diện mobile. Gửi đánh giá thành công chưa thấy thông báo sau khi đóng hộp thoại, cần kiểm tra thêm. Các điểm cần backend thống nhất ghi ở [mục tích hợp API thật](../can_trao_doi_voi_backend.md#tích-hợp-api-thật).

## 2026-12-15 · Thiết kế lại hai biểu đồ Thống kê

- Phạm vi: chỉ hai biểu đồ dưới bảng tổng hợp của `/admin/dashboard` và tab Thống kê (FR-AD-08, FR-OR-16). Sửa [ReportDashboard.tsx](../../app/components/reports/ReportDashboard.tsx) (thay phần vẽ trong `Charts`, thêm `StatusChart` và `TrendChart`, truyền `drill` vào `Charts`) và [reports.css](../../app/assets/reports.css) (bỏ style biểu đồ cũ, thêm style mới). Không đổi bộ lọc, KPI, bảng tổng hợp, modal chi tiết, gateway hay kiểu dữ liệu.
- Tài liệu đối chiếu: [report-spec](../report-spec.md) mục 4.1–4.3, [quy tắc nghiệp vụ](../01-business-rules.md) mục 10, [FR-AD-08](../use-cases/FR-AD-08-thong-ke-toan-he-thong.md), [FR-OR-16](../use-cases/FR-OR-16-thong-ke-su-kien.md), [thiết kế Giai đoạn 6](../interfaces-design/SEvent-Giai-doan-6-Thong-ke-bao-cao-va-XML.docx) mục "Đồng bộ biểu đồ và xuất báo cáo", NFR-09.
- **Đăng ký mới theo ngày** (`TrendChart`): thay đường vẽ bằng `div` xoay góc bằng biểu đồ đường SVG có trục X là ngày `dd/MM`, trục Y là số lượt (vạch chia số nguyên), lưới ngang mờ. Điền 0 cho ngày không có lượt vì #54 chỉ trả ngày có ≥ 1 lượt (report-spec mục 4.2); bản cũ nối thẳng qua khoảng trống nên hiển thị sai xu hướng. Ngày đọc theo `yyyy-MM-dd` dạng UTC để không lệch múi giờ. Rê chuột, chạm hoặc phím ←/→/Home/End hiện tooltip "thứ, ngày · N lượt đăng ký". Bỏ danh sách "Xem dữ liệu theo ngày", thay bằng bảng ẩn cho trình đọc màn hình. Thêm ba ô tổng lượt, ngày cao nhất, trung bình mỗi ngày. SVG vẽ theo bề rộng thật của thẻ (`ResizeObserver`) để chữ trục giữ 11 px; số mốc ngày giãn theo bề rộng.
- **Lượt theo trạng thái** (`StatusChart`): thay cột đứng cao 124 px bằng cột chồng nằm ngang, mỗi nhóm một hàng (giống mockup Giai đoạn 6): tên nhóm, thanh 5 trạng thái trên cùng một trục số có lưới, tổng bên phải (gồm cả Đã hủy như bản cũ). Số ghi trên đoạn đủ rộng; tooltip từng đoạn hiện nhóm, trạng thái, số lượt và % trong nhóm khi trỏ hoặc focus. Mỗi đoạn là nút mở drill-down #55 cùng nhóm và trạng thái như ô số của bảng (report-spec mục 4.3), khóa khi đang tải. Chú giải kèm tổng từng trạng thái để không phân biệt chỉ bằng màu. Giữ màu trạng thái cũ. Thẻ biểu đồ căn giữa nội dung theo chiều dọc để bớt khoảng trắng khi đứng cạnh thẻ xu hướng.
- Kiểm tra: `tsc --strict` cho `ReportDashboard.tsx` và Prettier trên phần đã sửa đều qua, chạy trên bản sao với các module phụ thuộc giả lập (máy phát triển thiếu dung lượng để chạy lệnh trực tiếp). Kiểm tra trực quan bằng Playwright với dữ liệu mẫu ở 1480 px và 400 px. **Chưa chạy** `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` trên repo và chưa xem với API thật. Vài dòng có sẵn trong bảng tổng hợp vẫn lệch Prettier như trước, không sửa vì ngoài phạm vi.

## 2026-12-15 · Rút gọn ô chỉ số và bảng tổng hợp Thống kê

- Phạm vi: ô chỉ số và bảng tổng hợp của `/admin/dashboard` và tab Thống kê (FR-AD-08, FR-OR-16), theo yêu cầu của chủ dự án là chỉ hiện thông tin dễ hiểu. Chỉ sửa [ReportDashboard.tsx](../../app/components/reports/ReportDashboard.tsx); không đổi API, gateway, kiểu dữ liệu, bộ lọc, biểu đồ, modal chi tiết hay file xuất CSV/XML (#56 vẫn đủ cột theo [report-spec](../report-spec.md) mục 4.4).
- Tài liệu đối chiếu: [report-spec](../report-spec.md) mục 3 (công thức 8 KPI), 4.1 (dòng của bảng), 4.3 (ô bấm được); [quy tắc nghiệp vụ](../01-business-rules.md) mục 10; [FR-AD-08](../use-cases/FR-AD-08-thong-ke-toan-he-thong.md); [thiết kế Giai đoạn 6](../interfaces-design/SEvent-Giai-doan-6-Thong-ke-bao-cao-va-XML.docx).
- **Lệch có chủ đích so với FR-AD-08** (chủ dự án chốt 15/12: không sửa backend, chỉ quyết định dữ liệu nào hiển thị ở đâu): dashboard không còn hiện đủ 8 KPI ở phần tổng. Tỷ lệ có mặt, tỷ lệ lấp đầy và nhu cầu vượt (đang chờ) chỉ xem theo từng nhóm trong bảng; tỷ lệ hủy không hiển thị. API #53 vẫn trả đủ 8 KPI.
- **Ô chỉ số** (giữ kiểu ô cũ): Tổng số đăng ký (= `totalRegistrations` + số Đã hủy), Đã hủy, Đăng ký thực tế (= `totalRegistrations`, mọi trạng thái trừ Cancelled), Có mặt, Vắng, Điểm đánh giá TB, Chứng nhận đã cấp. Số Đã hủy và Có mặt cộng từ các dòng của bảng vì khối `kpis` của #53 không có hai số này; mỗi phiên thuộc đúng một nhóm nên tổng các dòng bằng toàn phạm vi (report-spec mục 4.1).
- **Bảng**: Nhóm, Tổng số đăng ký (không bấm được vì #55 không lấy được cả lượt hủy lẫn lượt còn hiệu lực trong một lần), Đã hủy, Đăng ký thực tế, Chưa điểm danh (lượt `Confirmed`, chỉ hiện khi có nhóm khác 0), Có mặt, Vắng, Đang chờ, Tỷ lệ có mặt, Tỷ lệ lấp đầy, Chứng nhận đã cấp (`null` khi nhóm theo phiên hiện "–"). Bỏ các cột Sức chứa, Tỷ lệ hủy, Điểm đánh giá TB. Tiêu đề modal chi tiết dùng cùng nhãn ("Đăng ký thực tế", "Chưa điểm danh").
- Kiểm tra: `tsc --strict --noUnusedLocals` và Prettier cả file `ReportDashboard.tsx` đều qua trên bản sao (máy phát triển thiếu dung lượng để chạy lệnh trực tiếp); Prettier sửa luôn vài dòng thụt lề lệch có sẵn trong bảng vì bảng nằm trong phạm vi sửa. Kiểm tra trực quan bằng Playwright với số liệu của ảnh dashboard chủ dự án gửi: 279 / 34 / 245 / 189 / 42 / 3,5 / 122 khớp. **Chưa chạy** `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` trên repo và chưa xem với API thật.

## 2026-12-15 · Gộp ô chỉ số Thống kê thành hai thẻ

- Phạm vi: khối chỉ số phía trên bảng tổng hợp (FR-AD-08, FR-OR-16), theo thiết kế chủ dự án duyệt cùng ngày. Sửa [ReportDashboard.tsx](../../app/components/reports/ReportDashboard.tsx) (thay danh sách 7 ô bằng `registrationRows`, `outcomeCells`, `KpiCells`) và [reports.css](../../app/assets/reports.css) (`.rp-kpis`, thêm `.rp-kpi-*`). Bảng, biểu đồ, bộ lọc, modal chi tiết, file xuất và API không đổi.
- Tài liệu đối chiếu: [report-spec](../report-spec.md) mục 3 và 4.1, [FR-AD-08](../use-cases/FR-AD-08-thong-ke-toan-he-thong.md), [FR-OR-16](../use-cases/FR-OR-16-thong-ke-su-kien.md), [thiết kế Giai đoạn 6](../interfaces-design/SEvent-Giai-doan-6-Thong-ke-bao-cao-va-XML.docx) (số đếm 0 vẫn hiện "0"; lưới thu gọn dưới 768 px), [thiết kế Admin](../interfaces-design/SEvent-Dac-ta-giao-dien-Admin.docx) (màu, bo góc, mốc 768/1200 px).
- **Thẻ "Lượt đăng ký"**: hàng trên Tổng số đăng ký (`totalRegistrations` + Đã hủy), Đã hủy, Đăng ký thực tế (`totalRegistrations` = mọi trạng thái trừ Cancelled); hàng dưới Có mặt, Vắng (`absent`), Đang chờ (`waitlisted`), và Chưa điểm danh (lượt `Confirmed`) chỉ khi khác 0. Hàng dưới cộng lại đúng bằng Đăng ký thực tế. Thêm Đang chờ theo yêu cầu chủ dự án vì Đăng ký thực tế gồm cả lượt chờ: lượt chờ không bao giờ thành Có mặt/Vắng (chốt điểm danh chỉ chuyển `Confirmed` → `Absent`, BR-29; không có job nền, A6), nên Có mặt + Vắng nhỏ hơn Đăng ký thực tế. Đã hủy, Có mặt, Chưa điểm danh cộng từ các dòng của bảng như mục trước.
- **Thẻ "Đánh giá và chứng nhận"**: Điểm đánh giá trung bình ("–" khi chưa có đánh giá), Chứng nhận đã cấp.
- Giao diện: hai thẻ trắng `mg-card` đặt cạnh nhau (tỷ lệ 2,3 : 1), mỗi chỉ số là một ô nhỏ nền `#F8F8FB`, viền `#DBDCE4`, số màu `#312BC2` như ô KPI cũ; không thêm màu mới. Tiêu đề thẻ là `h2` gắn `aria-labelledby`, số liệu dùng `dl/dt/dd`. Dưới 1200 px hai thẻ xếp dọc; dưới 768 px hàng 4 ô chia 2 cột.
- Kiểm tra: `tsc --strict --noUnusedLocals` và Prettier cho `ReportDashboard.tsx` và `reports.css` đều qua trên bản sao. Ảnh Playwright ở 1260, 1100 và 400 px, có và không có ô Chưa điểm danh. **Chưa chạy** `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` trên repo và chưa xem với API thật.

## 2026-12-15 · Song ngữ Việt/Anh: hạ tầng và nút chuyển ngôn ngữ

- Phạm vi: PR 1 của giao diện song ngữ, chỉ phần khung dùng chung. Thêm [lang.ts](../../app/i18n/lang.ts), [lang.server.ts](../../app/i18n/lang.server.ts), [useT.ts](../../app/i18n/useT.ts), từ điển [common.ts](../../app/i18n/messages/common.ts), route [language.tsx](../../app/routes/language.tsx) (đăng ký trong [routes.ts](../../app/routes.ts)), [LanguageSwitch.tsx](../../app/components/sharedcomponents/LanguageSwitch.tsx) và [language.css](../../app/assets/language.css). Sửa [root.tsx](../../app/root.tsx) (loader trả `lang`, `<html lang>`, `ErrorBoundary`), năm layout ([public](../../app/layouts/public_layout.tsx), [auth](../../app/layouts/auth_layout.tsx), [attendance](../../app/layouts/attendance_layout.tsx), [admin](../../app/layouts/admin_layout.tsx), [organiser](../../app/layouts/organiser_layout.tsx)), [ManagementShell.tsx](../../app/components/sharedcomponents/ManagementShell.tsx), [RouteError.tsx](../../app/components/sharedcomponents/RouteError.tsx), [client.server.ts](../../app/api/client.server.ts), [tokens.server.ts](../../app/api/tokens.server.ts) và [session.server.ts](../../app/auth/session.server.ts). Các trang nội dung chưa dịch.
- Căn cứ: yêu cầu của chủ repo về nút chuyển Việt/Anh; [NFR-09](../00-overview.md) "Giao diện tiếng Việt" nên tiếng Việt vẫn là mặc định, không có cookie thì mọi trang hiển thị như cũ; [api-contract](../../api-contract.md) mục 1.4: `title`/`detail` của Backend chỉ có tiếng Việt và FE xử lý theo `code`, nên ở English FE dịch theo `code` rồi theo mã HTTP, còn lỗi từng ô (`errors`) giữ nguyên văn.
- Cách hoạt động: ngôn ngữ nằm trong cookie `sevent_lang` (`vi` hoặc `en`, HttpOnly, SameSite=Lax, 1 năm, thêm `Secure` theo [secure-cookie.server.ts](../../app/auth/secure-cookie.server.ts)). Nút bấm gửi form POST tới `/language`; route ghi cookie và chuyển về `returnTo` (chỉ nhận đường dẫn nội bộ, không nhận `//`, `/\` hay ký tự điều khiển), nên chạy được cả khi tắt JavaScript. Loader của root trả `lang` cho `<html lang>` và hook `useT(dict)`; loader/action phía máy chủ dùng `tFor(request, dict)`. Mỗi từ điển có `vi` và `en`, `en` dùng `satisfies typeof vi` nên thiếu khóa là lỗi biên dịch. Thuật ngữ giữ nguyên tiếng Anh: vai trò, trạng thái đăng ký, Event, Session, Check-in; dữ liệu người dùng không dịch. Lỗi API lấy ngôn ngữ từ `RequestState.lang` do middleware đặt từ cookie, nên không phải sửa chỗ gọi `api()`.
- Kiểm tra: `npm run lint`, `npm run typecheck`, `npm run build` đều qua; `npm run test:coverage` qua 216 test, dòng lệnh 52,69% (trước đó khoảng 52,5%). Thử bản build ở chế độ mock: `/login` và `/events` hiện đúng tiếng Việt khi không có cookie và tiếng Anh khi `sevent_lang=en`; `POST /language` đặt cookie và chặn `returnTo` kiểu `//evil.com`, `https://evil.com`. Chưa xem trên trình duyệt thật.
- Còn lại: dịch các trang nội dung (sự kiện, đăng ký, điểm danh, quản trị, thống kê), thông báo phía máy chủ còn lại như [forbidden.tsx](../../app/routes/forbidden.tsx) và [route.server.ts](../../app/reports/route.server.ts) ở PR 2–5. Đề nghị Backend hỗ trợ `Accept-Language` ghi ở [can_trao_doi_voi_backend.md](../can_trao_doi_voi_backend.md).

## Chạy thử và tiếp tục

- Chạy `npm run dev`, mở `/login`. Admin dùng `admin@sevent.local` với mật khẩu `admin`. Organiser mẫu dùng `organiser1@sevent.local` với mật khẩu `organiser123`. Participant mẫu dùng `participant1@sevent.local` hoặc `participant2@sevent.local` với mật khẩu `participant123`. Dữ liệu mock nằm trong bộ nhớ và mất khi khởi động lại máy chủ.
- Chạy với API thật: dựng backend theo [README Backend](https://github.com/teekawai/Event-Registration-and-Attendance-Management-System-Backend/blob/main/README.md) (`docker compose up`, nạp dữ liệu demo bằng `--seed`), rồi chạy `SEVENT_DATA_MODE=api SEVENT_API_URL=http://localhost:<cổng API>/api npm run dev`. Tài khoản demo của backend là `admin@example.com`, `organiser1@example.com`, `staff1@example.com`, `speaker1@example.com`, `participant01@example.com`…, mật khẩu do người seed đặt. Nếu Windows giữ chỗ cổng (xem `netsh interface ipv4 show excludedportrange protocol=tcp`), đổi `API_PORT` trong `.env` của backend và cổng dev của frontend.
- Để thử Phase 4, công bố một sự kiện có phiên bắt đầu trong vài phút tới, đặt hạn đăng ký trước giờ bắt đầu và sau giờ hiện tại. Gán Staff theo sự kiện và Speaker theo phiên. Participant đăng ký trước để lấy mã check-in.
- Để thử Phase 5, đăng nhập Participant mẫu `participant1@sevent.local` để đánh giá lượt đã có mặt. Admin mở sự kiện “Hội thảo chuyển đổi số” để cấp chứng nhận, rồi Participant xem tại mục Chứng nhận của tôi.
- Để thử Phase 6, Admin mở Thống kê hoặc mở một sự kiện đã công bố rồi chọn tab XML. Có thể mở rộng khoảng ngày để xem các phiên trong tương lai. Khi có contract backend, thay adapter mock và nghiệm thu lại dữ liệu, quyền, tệp xuất và báo lỗi nhập.

Khi bàn giao lần tiếp theo, thêm mục theo ngày hoặc giai đoạn, ghi rõ thay đổi, kết quả kiểm tra và phần đang chờ. Cập nhật checklist trong kế hoạch khi use case đạt tiêu chí nghiệm thu.

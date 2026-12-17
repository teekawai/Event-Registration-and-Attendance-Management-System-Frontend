# Output evaluation

## Nguyễn Quang Khải

| ID | Kết quả phù hợp | Sai khác hoặc điểm thiếu và người phát hiện | Rủi ro còn mở |
| --- | --- | --- | --- |
| AI-KHAI-001 | Đọc 42 use case, đối chiếu schema và lập kế hoạch 6 phase. | Khải yêu cầu dùng mốc hiện trạng do mình cung cấp và bỏ bước kiểm tra Git. | Đã đối chiếu đủ 42 mã use case. Chưa xác định commit riêng. |
| AI-KHAI-002 | Triển khai xác thực mock, phân quyền và quản trị sự kiện. | Lịch sử dự án ghi kết quả kiểm tra và giới hạn theo môi trường mock. | Lịch sử ghi typecheck, build và kiểm tra HTTP.  |
| AI-KHAI-004 | Triển khai điểm danh Staff và bảng chỉ đọc cho Speaker. | Lịch sử dự án ghi kết quả kiểm tra và giới hạn theo môi trường mock. | 29 test. HTTP ghi nhận Participant và Speaker cùng thấy trạng thái Có mặt. |
| AI-KHAI-005 | Triển khai đánh giá một lần, ẩn danh và cấp/in chứng nhận. | Lịch sử dự án ghi kết quả kiểm tra và giới hạn theo môi trường mock. | 33 test. HTTP kiểm tra ẩn danh, gửi lặp và quyền xem chứng nhận.  |
| AI-KHAI-006 | Triển khai báo cáo, xem chi tiết, xuất tệp và nhập XML. | Lịch sử dự án ghi kết quả kiểm tra và giới hạn theo môi trường mock. | 38 test. HTTP kiểm tra BOM, số liệu sau nhập. Hai XML xuất qua kiểm tra XSD mock. |
| AI-KHAI-008 | Thiết kế đăng nhập email/mật khẩu và điều hướng theo năm role. | Khải đã đối chiếu và xác nhận nội dung thiết kế. | Bản nguồn dẫn FR-CM-01/05. Thiếu commit thiết kế riêng. |
| AI-KHAI-009 | Thiết kế sidebar Admin, form sự kiện và Organiser. | Khải đã đối chiếu và xác nhận nội dung thiết kế. | Bản nguồn ánh xạ tám use case Admin. Khải đã xác nhận phần thiết kế. |
| AI-KHAI-010 | Đặc tả đăng ký, sức chứa, vị trí chờ và tự nâng lượt. | Khải đã đối chiếu và xác nhận nội dung thiết kế. | Đề xuất ca hai người tranh chỗ cuối. Kết quả chạy ca riêng chưa được cung cấp. |
| AI-KHAI-011 | Thiết kế check-in mobile, chốt vắng và màn Speaker. | Khải đã đối chiếu và xác nhận nội dung thiết kế. | Đặc tả có ca 07:29 và 07:30. Xem AI-KHAI-004 cho kết quả triển khai. |
| AI-KHAI-012 | Thiết kế đánh giá, ẩn danh và bản in chứng nhận. | Khải đã đối chiếu và xác nhận nội dung thiết kế. | Đề xuất ca cấp 120 rồi 0. Xem AI-KHAI-005 cho kết quả triển khai. |
| AI-KHAI-013 | Thiết kế dashboard, drill-down và lỗi nhập tệp. | Khải đã đối chiếu và xác nhận nội dung thiết kế. | Đề xuất ca trùng dòng cuối không ghi một phần. Xem AI-KHAI-006 cho kết quả triển khai. |

## Nguyễn Minh Hiển

| ID | Kết quả phù hợp | Sai khác hoặc điểm thiếu và người phát hiện | Rủi ro còn mở |
| --- | --- | --- | --- |
| AI-HIEN-001 | Clone và cài đặt đúng; giải thích được lỗi `&` khi chạy bằng `!`. | Lệnh `gh auth login` đầu tiên AI đưa dùng cú pháp PowerShell nên lỗi trong bash. Hiển chạy và gặp lỗi, AI sửa lệnh. | — |
| AI-HIEN-002 | Dựa trên checklist và trạng thái nhánh thật. | Không ghi nhận. | Báo cáo là ảnh chụp ngày 14/12, nhanh cũ. |
| AI-HIEN-003 | Phát hiện lệch contract thật; sau khi sửa, mọi thay đổi đều có nguồn. | Kế hoạch sửa đầu tiên trộn suy luận với dữ kiện, và AI tìm nhầm vị trí tài liệu. Hiển phát hiện. | Nguồn là tài liệu Backend, có thể đổi sau 14/12. |
| AI-HIEN-004 | Khớp `api-contract.md` 1.2 và DTO của Backend; nghiệm thu end-to-end đạt. | Agent làm đổi `package-lock.json` ngoài phạm vi; Hiển hỏi, AI hoàn tác. AI sửa màn gán Staff/Speaker mà không hỏi riêng (xem AI-HIEN-009). | Câu hỏi mở với Backend ghi ở `can_trao_doi_voi_backend.md`; role trong token có thể cũ tới 15 phút. |
| AI-HIEN-005 | Trả lời có dẫn file cụ thể. | Không ghi nhận. | — |
| AI-HIEN-006 | Sửa đúng các điểm lệch có nguồn. | AI tự phát hiện đã đánh giá quá mức rủi ro "bản production dùng mock auth". | Trang công khai chưa hiện đơn vị của Speaker (FR-OR-05); đã ghi vào docs. |
| AI-HIEN-007 | Tách nhánh không mất dòng code nào (nhánh cuối giống hệt nhánh gốc). | Chuỗi 11 PR xếp chồng dựng trên PR #28 chưa merge, khó review và merge; Hiển phát hiện. Lệnh rebase tương tác bị treo khi Hiển chạy. | Đã thay bằng PR #45. |
| AI-HIEN-008 | Chạy được với Backend Docker. | Mật khẩu demo do AI tự chọn lúc seed ở phiên trước mà không báo rõ; Hiển phát hiện khi hỏi. | Mật khẩu demo local chỉ nằm trong hội thoại. |
| AI-HIEN-009 | Thay đổi có căn cứ A4, BR-07/08, FR-OR-04/05 của Backend. | Thay đổi hành vi màn hình không được báo trước và chưa ghi vào docs; Hiển phát hiện. | Chế độ mock vẫn theo use case cũ. |
| AI-HIEN-010 | Không viết lại lịch sử `main`; PR #45 không conflict. | Không ghi nhận. | PR #45 lớn (84 file, +5.976/−490). |
| AI-HIEN-011 | Phát hiện server vẫn chạy, không khởi động trùng. | Không ghi nhận. | Dev server có thể bị dừng lại khi máy thiếu RAM. |
| AI-HIEN-012 | Chỉ rõ dòng code và tài liệu gốc cho từng điểm. | Không ghi nhận. | Các điểm lệch FR-AD-08 và BR mục 10 vẫn còn trên `main`; reviewer đối chiếu đặc tả có thể đánh trượt. |
| AI-HIEN-013 | Prompt dẫn đúng đặc tả. | Không ghi nhận. | — |
| AI-HIEN-014 | Giữ nguyên bản Hiển duyệt, chỉ thêm sửa lint. | Bản issue đầu quá dài; Hiển yêu cầu rút gọn. Coverage giảm vì biểu đồ mới chưa có test. | `TrendChart`, `StatusChart` chưa có test riêng. |
| AI-HIEN-015 | Không thêm thư viện; typecheck bắt khóa thiếu; file xuất không đổi. | AI làm theo kế hoạch từng PR nên lúc Hiển test mới có header được dịch; Hiển phát hiện. Lỗi chi tiết từng ô của Backend vẫn là tiếng Việt. | Dashboard, tab XML, điểm danh Staff, hộp thoại đánh giá mới được kiểm bằng code và curl. |
| AI-HIEN-016 | Mỗi PR chỉ hiện phần thay đổi của nó. | Cách xếp chồng dựa vào việc reviewer đổi base trước khi merge; thực tế 4 PR bị merge nhầm base (AI-HIEN-017). | — |
| AI-HIEN-017 | Không mất code, không phải review lại. | Nguyên nhân gốc là quy trình xếp chồng AI đề xuất ở AI-HIEN-016. | Còn nhánh thừa `revert-62-…` và các nhánh `feat/53…56` trên GitHub. |
| AI-HIEN-018 | Số liệu đo thật trên máy. | Không ghi nhận. | Hướng deploy demo khác quyết định deploy chính thức của nhóm (VPS, 11/12). |
| AI-HIEN-019 | Tìm đúng nguyên nhân trang dài thừa. | AI ghi nhầm trong docs rằng chỉ Admin/Organiser có menu; AI tự phát hiện và sửa. | `management.css` lệch Prettier sẵn trên `main`. |
| AI-HIEN-020 | Chẩn đoán đúng cả 3 lỗi; dữ liệu đạt NFR-08. | AI viết nhầm tên cột trong câu truy vấn kiểm tra (`MigrationId`); AI tự sửa. | Chuỗi kết nối tài khoản quản trị đã chia cho cả nhóm; nên đổi mật khẩu và tạo user quyền hẹp. |
| AI-HIEN-021 | Sửa đúng nguyên nhân, kiểm chứng bằng `/health`. | AI chẩn đoán `WEBSITES_PORT` mà chưa biết app dùng sitecontainers; Hiển phản bác. Bản cài Azure CLI qua winget bị kẹt. | Giá trị `Jwt__Key` từng lộ trong hội thoại, nên đổi; App Service B1 tốn credit. |
| AI-HIEN-022 | Prompt chép nguyên văn, bí mật đã ẩn. | Khối log dán vào chỉ được tóm tắt, không chép nguyên văn. | Họ tên đầy đủ, Human evaluation và bản nháp Reflection cần Hiển xác nhận. |
| AI-HIEN-023 | Tìm đúng nguyên nhân lỗi 400 từ log FE và trang inspect của ngrok. | Lỗi kiểm tra CSRF sau proxy HTTPS chưa được phát hiện trước khi bàn giao; Hiển phát hiện khi đăng nhập. Lần lỗi thứ hai là nhập email không có trong dữ liệu seed. | Lỗi này cũng sẽ xảy ra khi deploy sau Caddy, chưa sửa trong repo; ngrok không tự chạy lại khi máy khởi động lại. |

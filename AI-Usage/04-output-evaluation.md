# Output evaluation — Nguyễn Quang Khải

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

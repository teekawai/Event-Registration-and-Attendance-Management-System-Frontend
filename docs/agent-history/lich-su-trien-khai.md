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

## Chạy thử và tiếp tục

- Chạy `npm run dev`, mở `/login`. Admin dùng `admin@sevent.local` với mật khẩu `admin`. Organiser mẫu dùng `organiser1@sevent.local` với mật khẩu `organiser123`. Participant mẫu dùng `participant1@sevent.local` hoặc `participant2@sevent.local` với mật khẩu `participant123`. Dữ liệu mock nằm trong bộ nhớ và mất khi khởi động lại máy chủ.
- Khi có đặc tả API, triển khai adapter phía máy chủ theo `ManagementGateway` và `RegistrationGateway`, đổi factory và ánh xạ kiểu dữ liệu, phân trang, lỗi theo trường và mã lỗi. Tích hợp xác thực thật qua lớp phiên riêng.
- Phase 4–6 còn chờ triển khai. Mục Thống kê trong menu Admin hiện có route, KPI và xuất báo cáo thuộc Phase 6.

Khi bàn giao lần tiếp theo, thêm mục theo ngày hoặc giai đoạn, ghi rõ thay đổi, kết quả kiểm tra và phần đang chờ. Cập nhật checklist trong kế hoạch khi use case đạt tiêu chí nghiệm thu.

# Bàn giao cho coding agent · Tích hợp backend thật

## Mục tiêu và điểm xuất phát

Chuyển các luồng SEvent từ mock sang API thật. Sau khi tích hợp, địa chỉ backend được cấu hình theo môi trường và việc đổi URL không cần sửa mã nguồn. Giữ khả năng chạy mock để phát triển và kiểm thử.

Tại thời điểm bàn giao, cả sáu giai đoạn đã có bản mock. Các API nghiệp vụ đi qua gateway phía server, nhưng chưa có bộ đọc URL backend tập trung hoặc adapter HTTP. Nhiều loader, action và layout còn import xác thực trực tiếp từ `mock-auth.server.ts`. Riêng báo cáo và XML, factory hiện chứa cả logic mock nên cần tách phần đó khi thêm adapter. [Kế hoạch triển khai](./ke-hoach-trien-khai.md) hiện vẫn ghi Giai đoạn 6 chưa triển khai, nên đối chiếu lại các điểm vào ở hàng 5 của mục 4 với nhánh chính trước khi làm nhóm đó.

Đọc trước [quy ước frontend](./agent.md), [kế hoạch triển khai](./ke-hoach-trien-khai.md), [lịch sử làm việc](./agent-history/lich-su-trien-khai.md) và [các câu hỏi còn mở với backend](./can_trao_doi_voi_backend.md).

## 1. Lấy contract và lập bảng ánh xạ

- Tìm bản OpenAPI/Swagger, URL môi trường kiểm thử, tài khoản theo vai trò và dữ liệu kiểm thử do backend cung cấp. Theo [quy ước đóng góp](./CONTRIBUTING.md), API đi theo `doc/api-contract.md` của repo Backend. Các nguồn hiện có trong repo Backend:
  - [`doc/api-contract.md`](https://github.com/teekawai/Event-Registration-and-Attendance-Management-System-Backend/blob/main/doc/api-contract.md): quy ước chung (mục 1) và danh sách endpoint có số `#` (mục 2).
  - [`doc/srs/use-cases/`](https://github.com/teekawai/Event-Registration-and-Attendance-Management-System-Backend/tree/main/doc/srs/use-cases): mục API của từng use case ghi số endpoint, request, response và lỗi.
  - Swagger UI `/swagger` và OpenAPI `/openapi/v1.json` của API, theo [README Backend](https://github.com/teekawai/Event-Registration-and-Attendance-Management-System-Backend/blob/main/README.md).
  - [`doc/postman/`](https://github.com/teekawai/Event-Registration-and-Attendance-Management-System-Backend/tree/main/doc/postman): mỗi nhóm endpoint một collection, có request thành công và request lỗi.
- Đối chiếu từng phương thức gateway với endpoint, query, body, response, mã lỗi và quyền. Các mã FR trong [use case](./use-cases) dùng để xác định phạm vi. Dùng contract backend đã xác nhận để viết adapter. [Schema thiết kế](./sevent_schema.sql) giúp hiểu dữ liệu, nhưng không xác định payload HTTP.
- Ghi lại chỗ khác nhau giữa contract và kiểu giao diện hiện tại. Chốt trước cơ chế phiên, sai khác phân trang, thứ tự trạng thái, múi giờ, định dạng tệp và các mục đang mở. Nếu thiếu contract cho một nhóm, tiếp tục phần độc lập và ghi rõ nhóm chưa thể tích hợp. Các điểm contract đã quy định:
  - **Phân trang** ([api-contract](https://github.com/teekawai/Event-Registration-and-Attendance-Management-System-Backend/blob/main/doc/api-contract.md) mục 1.5): response là `{ items, page, pageSize, totalCount, totalPages }`, còn DTO giao diện trong [kế hoạch triển khai](./ke-hoach-trien-khai.md) là `{ items, total, page, pageSize }`. `pageSize` từ 1 đến 100, `sort` dùng tiền tố `-` để giảm dần.
  - **Ngày giờ** (mục 1.3): backend trả chuỗi ISO 8601 giờ UTC có offset. Chuỗi gửi lên phải có offset, thiếu offset bị `400`. Tham số lọc `from`, `to` là ngày `yyyy-MM-dd` theo giờ Việt Nam, gồm cả hai đầu.
  - **Role** (mục 1.2, [tổng quan](https://github.com/teekawai/Event-Registration-and-Attendance-Management-System-Backend/blob/main/doc/srs/00-overview.md) A1): một tài khoản có thể có nhiều role, trả trong mảng `roles`.
  - **Chi tiết sự kiện** (mục 2): #17 trả sự kiện kèm các phiên. Lịch sử trạng thái (#22), Staff (#27) và Speaker của phiên (#30) là các endpoint riêng.

## 2. Cấu hình môi trường và tạo HTTP client

Thêm bộ đọc cấu hình ở module `.server.ts` và file `.env.example` không chứa bí mật. Tên biến địa chỉ API là `SEVENT_API_URL`, theo [issue #25](https://github.com/teekawai/Event-Registration-and-Attendance-Management-System-Frontend/issues/25). Compose production của Backend đặt giá trị `http://api:8080/api`, đã gồm tiền tố `/api`. Khi chạy Backend bằng Docker trên máy, API nằm ở cổng 8080 theo [README Backend](https://github.com/teekawai/Event-Registration-and-Attendance-Management-System-Backend/blob/main/README.md).

```dotenv
SEVENT_DATA_MODE=mock
SEVENT_API_URL=http://localhost:8080/api
```

- Khi dùng `SEVENT_DATA_MODE=api`, yêu cầu URL hợp lệ và báo lỗi cấu hình rõ ràng nếu thiếu. Kiểm tra cách nạp biến ở cả `npm run dev` và bản build chạy bằng `npm run start`. Xác nhận URL có chứa tiền tố như `/api` hay không và giữ tiền tố khi ghép đường dẫn.
- HTTP client dùng chung xử lý query, phương thức, header xác thực theo contract và `AbortSignal` từ request khi phù hợp. Hỗ trợ JSON, response rỗng, multipart và tải tệp. Giữ nguyên bytes, kiểu nội dung và tên tệp do API trả về.
- Ánh xạ lỗi nghiệp vụ về `ManagementError` và kiểu lỗi trường đang dùng. Phân biệt 401, 403, 404, 409, 422 và lỗi mạng. Giữ mã lỗi cần cho giao diện, gồm `XML_INVALID` và danh sách lỗi theo dòng. Chế độ API giữ nguyên lỗi khi backend mất kết nối để người dùng biết thao tác chưa được xác nhận.
- Theo [api-contract](https://github.com/teekawai/Event-Registration-and-Attendance-Management-System-Backend/blob/main/doc/api-contract.md) mục 1.4, lỗi trả dạng ProblemDetails (`application/problem+json`) có thêm `code`, `errors` và `traceId`. Xử lý theo `code`, không theo `title` hay `detail`. `errors` là đối tượng mỗi trường một mảng thông báo, hoặc `null`. Riêng `XML_INVALID` có thêm `stage` (`Schema` hoặc `Business`) và `xmlErrors` gồm `{ line, column, row, field, message }`. Bảng mã lỗi nằm cùng mục.
- Giữ bí mật và thông tin xác thực ở server. Lấy địa chỉ upstream từ cấu hình, giữ đường dẫn endpoint trong adapter và lọc thông tin nhạy cảm khỏi log.

## 3. Tích hợp xác thực trước

- Tạo điểm vào xác thực phía server cho đăng nhập, đăng ký, đọc phiên, kiểm tra role, gia hạn nếu contract hỗ trợ và đăng xuất. Cập nhật import trong route, layout và các helper `route.server.ts` để chọn mock hoặc API theo cùng cấu hình.
- Đối chiếu `/auth/register`, `/auth/login`, `/auth/me`, `/auth/refresh` và cơ chế logout theo contract. Chuyển thông tin phiên cần thiết cho gateway qua request hoặc context phía server.
- Contract đã quy định ([api-contract](https://github.com/teekawai/Event-Registration-and-Attendance-Management-System-Backend/blob/main/doc/api-contract.md) mục 1.2, [BR-03](https://github.com/teekawai/Event-Registration-and-Attendance-Management-System-Backend/blob/main/doc/srs/01-business-rules.md)):
  - Access token gửi ở header `Authorization: Bearer <accessToken>`. Access token sống 15 phút, refresh token 7 ngày.
  - `POST /auth/refresh` (#3a) chỉ trả access token mới, không cấp refresh token mới (không xoay vòng). Refresh token sai hoặc hết hạn trả `401 UNAUTHORIZED`, khi đó xóa token và chuyển về `/login`.
  - Đăng xuất không có endpoint, chỉ xóa access token và refresh token phía frontend.
- Giữ điều hướng theo role, kiểm tra ownership ở backend, xử lý phiên hết hạn và duy trì quy tắc `returnTo` chỉ nhận đích nội bộ. Với thao tác ghi có kết quả không xác định, đọc lại trạng thái hoặc dùng cơ chế chống gửi lặp theo contract trước khi gửi lại.
- Theo [FR-CM-05](https://github.com/teekawai/Event-Registration-and-Attendance-Management-System-Backend/blob/main/doc/srs/use-cases/FR-CM-05-giao-dien-theo-role.md), menu gồm mục của mọi role người dùng có, và route cho vào nếu khớp ít nhất một role. Sai role chuyển tới `/403`.
- Theo [FR-PA-01](https://github.com/teekawai/Event-Registration-and-Attendance-Management-System-Backend/blob/main/doc/srs/use-cases/FR-PA-01-dang-ky-tai-khoan.md) và BR-08, email của tài khoản chưa kích hoạt phải gửi kèm `activationCode`. Thiếu hoặc sai mã trả `400 VALIDATION_FAILED` ở trường `activationCode`, và frontend hiện ô nhập mã khi gặp lỗi này.

## 4. Thay adapter theo thứ tự phụ thuộc

Giữ các loader/action và kiểu dữ liệu giao diện làm điểm tích hợp. Adapter HTTP chuyển dữ liệu backend sang các kiểu hiện tại. Sửa giao diện ở những chỗ contract thực tế yêu cầu khác.

| Thứ tự | Điểm vào hiện tại | Phạm vi cần nối |
| --- | --- | --- |
| 1 | [Management gateway](../app/management/gateway.server.ts) · [Kiểu dữ liệu](../app/management/contracts.ts) | Người dùng, Organiser, loại sự kiện, địa điểm, sự kiện, phiên và phân công Staff/Speaker. |
| 2 | [Registration gateway](../app/registration/gateway.server.ts) · [Kiểu dữ liệu](../app/registration/contracts.ts) | Sự kiện công khai, đăng ký, hủy, Đăng ký của tôi, chi tiết, lịch sử và danh sách chờ. |
| 3 | [Attendance gateway](../app/attendance/gateway.server.ts) · [Kiểu dữ liệu](../app/attendance/contracts.ts) | Phiên được giao, dữ liệu người tham dự, tổng hợp, check-in, chốt vắng và sửa nhầm vắng. |
| 4 | [Outcomes gateway](../app/outcomes/gateway.server.ts) · [Kiểu dữ liệu](../app/outcomes/contracts.ts) | Gửi và xem đánh giá, ẩn danh cho Speaker, xét/cấp chứng nhận và dữ liệu bản in. |
| 5 | [Reporting gateway](../app/reports/gateway.server.ts) · [Kiểu dữ liệu](../app/reports/contracts.ts) | Thống kê, xu hướng, xem chi tiết, CSV/XML báo cáo, XSD và nhập/xuất đăng ký. Dùng [route tải tệp](../app/routes/report-download.tsx) và [route nhập tệp](../app/routes/report-import.tsx) làm điểm vào frontend. |

- Gán Staff ([FR-OR-04](https://github.com/teekawai/Event-Registration-and-Attendance-Management-System-Backend/blob/main/doc/srs/use-cases/FR-OR-04-quan-ly-staff.md)) và Speaker ([FR-OR-05](https://github.com/teekawai/Event-Registration-and-Attendance-Management-System-Backend/blob/main/doc/srs/use-cases/FR-OR-05-quan-ly-speaker.md)) trả `activationCode`. Mã chỉ khác `null` khi tài khoản được gán chưa kích hoạt và chỉ trả một lần (BR-08).
- Sửa nhầm vắng dùng endpoint check-in #41 kèm `note` bắt buộc, chuyển `Absent → Attended`. Cửa sổ giờ check-in không áp dụng, và sự kiện đã `Completed` trả `422` ([FR-ST-03](https://github.com/teekawai/Event-Registration-and-Attendance-Management-System-Backend/blob/main/doc/srs/use-cases/FR-ST-03-check-in.md) luồng 3d, BR-30).
- Đặt điều kiện chuyển trạng thái, tính lượt chờ, điểm danh, xét chứng nhận và giao dịch nhập tệp ở API thật. Adapter chỉ ánh xạ dữ liệu và lỗi. Kiểm tra các đường gọi còn đọc kho mock, đặc biệt quyền gửi đánh giá, truy vấn người tham dự dùng chung và logic nhập XML.
- Chuyển từng nhóm theo thứ tự trên. Giữ mock làm nguồn dữ liệu thống nhất trong chế độ mock. Khi nghiệm thu chế độ API, xác nhận các luồng đọc và ghi liên quan đều dùng cùng backend để tránh ghi ở một nguồn nhưng đọc ở nguồn khác.

## 5. Nghiệm thu và bàn giao

- Chạy `npm run lint`, `npm run typecheck`, `npm test` và `npm run build`. Giữ các test mock hiện tại và bổ sung ca kiểm tra adapter cho payload, phân trang, lỗi và tệp.
- Với backend kiểm thử, chạy luồng Admin tạo sự kiện → Organiser tạo phiên và phân công → Participant đăng ký → Staff check-in/chốt → Speaker xem → Participant đánh giá → cấp và xem chứng nhận → xuất báo cáo/nhập XML. Kiểm tra lại số liệu sau khi ghi và đối chiếu bản in trên trình duyệt.
- Kiểm tra riêng sai quyền, gỡ phân công, phiên hết hạn, lỗi mạng, gửi lặp và tệp XML lỗi không tạo dữ liệu dở dang. Đối chiếu nội dung file tải với đúng bộ lọc và phạm vi sự kiện.
- Đổi URL sang môi trường kiểm thử khác bằng biến môi trường và chạy lại một luồng đọc cùng một luồng ghi. Kiểm tra cả bản dev và bản production build. Chạy thêm một luồng với chế độ mock để xác nhận vẫn dùng được dữ liệu mẫu.
- Ghi kết quả theo từng nhóm vào [lịch sử làm việc](./agent-history/lich-su-trien-khai.md). Phân biệt ca đã chạy với API thật, ca mới kiểm tra bằng mock và nội dung còn chờ backend xác nhận.

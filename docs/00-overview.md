# SEvent – Tổng quan SRS

> Hệ thống quản lý đăng ký và điểm danh sự kiện (đề SSI06), Nhóm 4.
> Phiên bản 1.2, ngày 07/12/2026. Người soạn: Tuấn (leader). Mọi thay đổi đi qua Pull Request.

File này chứa **mọi phần chung** của SRS. Quy tắc nghiệp vụ ở [`01-business-rules.md`](01-business-rules.md); mỗi chức năng có 1 file riêng trong [`use-cases/`](use-cases/) (danh sách ở [mục 9](#9-danh-sách-use-case)).

**Cách đọc mã:** `FR-xx-nn` là yêu cầu chức năng (giữ nguyên mã của đề), `BR-nn` là quy tắc nghiệp vụ, `NFR-nn` là yêu cầu phi chức năng. Code, test và PR ghi mã này khi liên quan, ví dụ commit `feat(registration): auto-promote waitlist (BR-23)`.

Mục lục: [1. Mục đích](#1-mục-đích) · [2. Phạm vi](#2-phạm-vi) · [3. Vai trò](#3-vai-trò-người-dùng) · [4. Thuật ngữ](#4-thuật-ngữ) · [5. Giả định](#5-giả-định-và-ràng-buộc) · [6. Phi chức năng & stack](#6-yêu-cầu-phi-chức-năng-và-tech-stack) · [7. Ma trận quyền](#7-ma-trận-phân-quyền-đề-xuất) · [8. Luồng end-to-end](#8-luồng-nghiệp-vụ-chính-end-to-end) · [9. Use case](#9-danh-sách-use-case) · [10. Quyết định](#10-quyết-định-đã-chốt)

---

## 1. Mục đích
SEvent là **nền tảng quản lý sự kiện** cho các nhà tổ chức (công ty, cộng đồng, câu lạc bộ, cá nhân) tổ chức sự kiện gồm nhiều phiên: công bố sự kiện, nhận đăng ký theo từng phiên, quản lý danh sách chờ khi hết chỗ, điểm danh tại chỗ, thu đánh giá, xét điều kiện và cấp chứng nhận tham dự.

## 2. Phạm vi

**Làm:**
- Quản lý loại sự kiện, địa điểm, sự kiện, phiên, Staff, Speaker.
- Đăng ký phiên, danh sách chờ tự động, hủy đăng ký.
- Check-in, đánh dấu vắng, kết quả điểm danh.
- Đánh giá phiên, xét điều kiện và cấp chứng nhận.
- Nhập/xuất danh sách đăng ký bằng XML có kiểm tra XSD.
- Dashboard và báo cáo tổng hợp, xuất CSV/XML.

**KHÔNG làm** (không tự thêm, kể cả khi thấy "tiện"):
- 7 chức năng nhóm đã bỏ ngày 03/12/2026: FR-CM-03 sửa thông tin cá nhân, FR-CM-04 đổi mật khẩu, FR-AD-03 khóa/mở khóa tài khoản, FR-OR-09 đẩy người khỏi danh sách chờ thủ công, FR-OR-12 thu hồi chứng nhận, FR-ST-06 check-out, FR-PA-09 xác minh chứng nhận.
- Thanh toán, gửi email/SMS/thông báo, quên mật khẩu, đăng nhập bằng mạng xã hội, ứng dụng di động, job chạy nền.

## 3. Vai trò người dùng

| Role (mã trong code) | Ai | Cách có tài khoản | Phạm vi dữ liệu |
|---|---|---|---|
| `Admin` | Quản trị nền tảng | Seed sẵn | Toàn hệ thống |
| `Organiser` | Nhà tổ chức (công ty, cộng đồng, CLB…) | Admin tạo (FR-AD-02) | Các sự kiện mình phụ trách (`events.organiser_id`) |
| `Staff` | Người điểm danh tại sự kiện | Organiser gán theo email (FR-OR-04); thêm vào tài khoản cá nhân | Các sự kiện mình được gán (`event_staff`) |
| `Speaker` | Diễn giả | Organiser gán theo email (FR-OR-05); thêm vào tài khoản cá nhân | Các phiên mình được gán (`session_speakers`) |
| `Participant` | Người tham gia | Tự đăng ký (FR-PA-01); mọi tài khoản cá nhân đều có | Lượt đăng ký, đánh giá, chứng nhận của chính mình |
| Khách | Bất kỳ ai, chưa đăng nhập | Không | Danh sách và chi tiết sự kiện công khai |

Có 2 loại tài khoản (A1):
- **Tài khoản hệ thống/nhà tổ chức:** chỉ 1 role `Admin` hoặc `Organiser`, không kèm role khác (không đăng ký phiên, không điểm danh).
- **Tài khoản cá nhân:** luôn có `Participant`, có thể có thêm `Staff` và/hoặc `Speaker`. Một người vừa tham dự sự kiện này vừa làm Staff/Speaker ở sự kiện khác bằng **một** tài khoản. Role chỉ mở chức năng; dữ liệu được xem/làm vẫn giới hạn theo phân công (BR-04).

## 4. Thuật ngữ

Cột "Code" là tên dùng thống nhất trong code BE/FE và DB. Không đặt tên khác cho cùng một khái niệm.

| Tiếng Việt | Code (class / enum) | Bảng DB | Nghĩa |
|---|---|---|---|
| Người dùng, tài khoản | `User` | `users` | Một người hoặc một nhà tổ chức. Có thể chưa kích hoạt (A4). |
| Role của tài khoản | `UserRole`, enum `Role` | `user_roles` | Một tài khoản có 1 hoặc nhiều role (A1). |
| Loại sự kiện | `Category` | `categories` | Hội thảo, workshop, ngày hội việc làm… |
| Địa điểm | `Venue` | `venues` | Phòng/hội trường, có sức chứa. |
| Sự kiện | `Event`, enum `EventStatus` | `events` | Chương trình có thời gian bắt đầu/kết thúc, gồm ≥ 1 phiên, do 1 Organiser phụ trách. |
| Lịch sử trạng thái sự kiện | `EventStatusHistory` | `event_status_history` | Mỗi lần đổi trạng thái sự kiện 1 dòng (BR-14). |
| Phiên | `Session` | `sessions` | Một buổi trong sự kiện, tại 1 địa điểm, có sức chứa riêng. Người tham gia đăng ký theo phiên. |
| Gán Staff | `EventStaff` | `event_staff` | Staff được gán vào sự kiện. |
| Gán diễn giả | `SessionSpeaker` | `session_speakers` | Speaker được gán vào phiên. |
| Lượt đăng ký | `Registration`, enum `RegistrationStatus`, `RegistrationSource` | `registrations` | Một người đăng ký một phiên; có mã đăng ký 8 ký tự để check-in (BR-26). |
| Lịch sử trạng thái lượt đăng ký | `RegistrationStatusHistory` | `registration_status_history` | BR-27. |
| Danh sách chờ | (lượt `Waitlisted`) | `registrations` | Các lượt `Waitlisted` của một phiên, xếp theo `registered_at`. Không có bảng riêng. |
| Điểm danh | (lượt `Attended`/`Absent`) | `registrations` | Trạng thái + `check_in_at` trên lượt đăng ký. Không có bảng riêng. |
| Đánh giá | `Feedback` | `feedbacks` | 1–5 sao + nhận xét cho 1 lượt `Attended`. |
| Chứng nhận | `Certificate` | `certificates` | Tối đa 1 / người / sự kiện. |
| Tỷ lệ tham dự | (đã bỏ) | – | Không còn dùng để xét chứng nhận (BR-33, BR-34). |
| Nhà tổ chức / nơi công tác | `User.Organization` | `users.organization` | Với Organiser: tên nhà tổ chức (mỗi nhà tổ chức là 1 tài khoản Organiser). Với Speaker: nơi công tác, hiện ở trang công khai. |
| Chốt điểm danh | `FinalizeAttendance` | – | Chuyển mọi lượt `Confirmed` còn lại của phiên sang `Absent` (BR-29). |

## 5. Giả định và ràng buộc
- **A1.** Một email là một tài khoản, có thể có **nhiều role** (bảng `user_roles`). `Admin` và `Organiser` là tài khoản riêng, chỉ có đúng role đó. Tài khoản cá nhân luôn có `Participant`; `Staff`/`Speaker` được thêm khi Organiser/Admin gán lần đầu và giữ lại khi gỡ phân công.
- **A2.** Mỗi nhà tổ chức dùng **1 tài khoản Organiser**: `full_name` là người đại diện, `phone` là số liên hệ, `organization` là tên nhà tổ chức. Một Organiser phụ trách **nhiều sự kiện**, kể cả các sự kiện trùng giờ.
- **A3.** Ai cũng tự đăng ký được tài khoản cá nhân (Participant). Email là tên đăng nhập duy nhất (BR-01). Hệ thống **không xác minh email** (không gửi email).
- **A4.** Không có chức năng đổi/quên mật khẩu. Không ai đặt mật khẩu hộ tài khoản cá nhân: tài khoản do Organiser gán (FR-OR-04/05) hoặc do nhập XML (FR-OR-14) được tạo ở trạng thái **chưa kích hoạt** (`password_hash = NULL`, không đăng nhập được); chủ email kích hoạt bằng cách **Đăng ký** (FR-PA-01) với đúng email đó, nhập **mã kích hoạt** và tự đặt mật khẩu. Mã kích hoạt (BR-08) do BE sinh, trả **một lần** cho Organiser để báo cho chủ email; vì hệ thống không xác minh email (A3), không có mã thì không ai chiếm được tài khoản chưa kích hoạt (và quyền Staff/Speaker, lượt đăng ký đã có của nó). Chấp nhận có chủ đích: Đăng ký cho biết email đã dùng (`409`) hay đang chờ kích hoạt (`400` ở `activationCode`), nên người ngoài dò được trạng thái của một email; rủi ro thấp vì vẫn cần mã 8 ký tự để chiếm tài khoản (review #122). Riêng tài khoản Organiser do Admin tạo kèm mật khẩu rồi báo cho nhà tổ chức (FR-AD-02).
- **A5.** Thời gian lưu trong DB theo UTC (cột SQL Server kiểu `datetimeoffset`, ghi offset `+00:00`; chốt 07/12). Giao diện hiển thị và bộ lọc ngày tính theo giờ Việt Nam (UTC+7).
- **A6.** Hệ thống không chạy job nền. Mọi thay đổi trạng thái xảy ra khi có người thao tác (ví dụ Staff bấm "Chốt điểm danh").

## 6. Yêu cầu phi chức năng và tech stack

| Mã | Yêu cầu |
|---|---|
| NFR-01 | BE: ASP.NET Core Web API (.NET 10) + EF Core + SQL Server. FE: React (TypeScript) + Vite. Thư viện UI và biểu đồ: chưa chốt. Giao tiếp REST/JSON. |
| NFR-02 | Triển khai: cả API và FE đều phải deploy; FE gọi API đã deploy, không dùng localhost khi demo. **Nền tảng deploy chưa chốt.** |
| NFR-03 | Swagger/OpenAPI mô tả đủ mọi endpoint, có nút Authorize cho JWT; bật cả trên bản deploy. |
| NFR-04 | Validate ở cả FE (trước khi gửi) và BE (bắt buộc, không tin FE). Lỗi trả theo một format chung (ProblemDetails, `api-contract.md` mục 1.4). |
| NFR-05 | Xử lý exception tập trung (middleware), không trả stack trace ra ngoài. Mã HTTP đúng ngữ nghĩa (400/401/403/404/409/422/500). |
| NFR-06 | Bảo mật: mật khẩu BCrypt; xác thực JWT stateless có refresh token (BR-03), khóa ký lấy từ biến môi trường; CORS chỉ cho domain FE; không commit secret; chống XXE (BR-56). |
| NFR-07 | Danh sách có phân trang mặc định 10, tối đa 100 bản ghi/trang. API danh sách trả trong < 1 giây với dữ liệu seed. |
| NFR-08 | Seed data: đủ 5 role (tài khoản demo), ≥ 8 sự kiện trải trên ≥ 3 tháng và ≥ 3 loại, ≥ 25 phiên, ≥ 300 lượt đăng ký đủ mọi trạng thái, có đánh giá và chứng nhận, để mọi báo cáo đều có số liệu. |
| NFR-09 | Giao diện tiếng Việt, dùng được trên màn hình ≥ 1280px; màn check-in của Staff dùng được trên điện thoại. |

Tài liệu liên quan:
- [`../api-contract.md`](../api-contract.md): danh sách endpoint (method, path, mô tả). **Nguồn sự thật cho API.**
- [`../database/sevent_schema.sql`](https://github.com/teekawai/Event-Registration-and-Attendance-Management-System-Backend/blob/main/doc/database/sevent_schema.sql), `../database/sevent_erd.drawio`: thiết kế CSDL.
- [`../CONTRIBUTING.md`](https://github.com/teekawai/Event-Registration-and-Attendance-Management-System-Backend/blob/main/doc/CONTRIBUTING.md): quy ước code, branch, commit, PR, CI.
- [`report-spec.md`](report-spec.md): chi tiết công thức báo cáo, ví dụ tính tay, SQL đối chiếu; phần tối thiểu ở BR file mục 10.

## 7. Ma trận phân quyền *(đề xuất)*

Ký hiệu: ✔ được; **own** chỉ với dữ liệu mình sở hữu/được gán (BR-04); trống = không được (`403`).

| Chức năng | Khách | Participant | Speaker | Staff | Organiser | Admin |
|---|---|---|---|---|---|---|
| Đăng ký tài khoản | ✔ | | | | | |
| Xem sự kiện công khai | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| Danh sách người dùng, tạo Organiser | | | | | | ✔ |
| CRUD loại sự kiện, địa điểm | | | | | | ✔ |
| Xem danh sách loại, địa điểm (để chọn) | ✔ (loại) | ✔ (loại) | | | ✔ | ✔ |
| Tạo sự kiện, xóa sự kiện `Draft` | | | | | | ✔ |
| Sửa sự kiện, đổi trạng thái, xem lịch sử | | | | | own | ✔ |
| CRUD phiên | | | | | own | ✔ |
| Gán/gỡ Staff, Speaker | | | | | own | ✔ |
| Danh sách đăng ký của phiên | | | own (phiên) | own (sự kiện) | own | ✔ |
| Chi tiết + lịch sử lượt đăng ký | | own | | own | own | ✔ |
| Danh sách chờ | | | | | own | ✔ |
| Đăng ký phiên, hủy, đăng ký của tôi | | ✔ | | | | |
| Check-in, chốt điểm danh | | | | own | | |
| Kết quả điểm danh | | | own | own | own | ✔ |
| Gửi đánh giá | | own | | | | |
| Xem đánh giá phiên | | | own | | own | ✔ |
| Xét điều kiện, cấp chứng nhận | | | | | own | ✔ |
| Xem chứng nhận | | own | | | own | ✔ |
| Nhập/xuất XML | | | | | own | ✔ |
| Dashboard, xuất báo cáo | | | | | own | ✔ |

Tài khoản cá nhân có nhiều role được hợp quyền của các cột tương ứng, vẫn giới hạn theo phân công (ví dụ Participant kiêm Staff của sự kiện X chỉ check-in được ở X). Admin không check-in (đó là việc của Staff tại chỗ). Quyền của từng endpoint xem mục "Quyền" trong file use case tương ứng.

## 8. Luồng nghiệp vụ chính (end-to-end)

Luồng thầy yêu cầu: *Create → Publish → Register → Confirm/Waitlist → Attend → Feedback → Eligibility → Certificate*. Sơ đồ trạng thái chi tiết ở `01-business-rules.md` mục 2 (sự kiện) và mục 4 (lượt đăng ký).

| Bước | Ai | Chức năng | Kết quả |
|---|---|---|---|
| 1. Tạo | Admin | FR-AD-06 | Sự kiện `Draft`, gán Organiser |
| 2. Chuẩn bị | Organiser | FR-OR-01, 03, 04, 05 | Có phiên, Staff, Speaker |
| 3. Công bố | Organiser | FR-OR-02 | `Published`, hiện ở trang công khai |
| 4. Đăng ký | Participant | FR-PA-04 | `Confirmed` hoặc `Waitlisted` (BR-22) |
| 5. Hủy / đẩy chờ | Participant, hệ thống | FR-PA-05 | Người chờ đầu tiên lên `Confirmed` (BR-23) |
| 6. Đóng đăng ký | Organiser | FR-OR-02 | `RegistrationClosed` |
| 7. Điểm danh | Staff | FR-ST-03, 04 | `Attended` / `Absent` |
| 8. Đánh giá | Participant | FR-PA-07 | Đánh giá phiên đã dự |
| 9. Hoàn thành | Organiser | FR-OR-02 | `Completed`, khóa điểm danh |
| 10. Xét + cấp | Organiser | FR-OR-10, 11 | Chứng nhận cho người đủ điều kiện |
| 11. Nhận | Participant | FR-PA-08 | Xem/in chứng nhận |

**Kịch bản demo end-to-end (theo yêu cầu của thầy):** Participant đăng ký phiên trên FE đã deploy → API ghi DB → Organiser mở dashboard thấy tổng lượt đăng ký tăng 1 → Organiser nhập 1 file XML lỗi (bị từ chối, DB không đổi) rồi 1 file hợp lệ (dashboard tăng tương ứng).

**Quy tắc biên dùng để test:** phiên `capacity = 2` đã có 1 `Confirmed`; người thứ 2 đăng ký → `Confirmed`; người thứ 3 → `Waitlisted` số 1; người thứ 2 hủy → người thứ 3 tự lên `Confirmed` (BR-22, BR-23).

## 9. Danh sách use case

Route, màn hình và chi tiết UI trong các use case là đề xuất; nhóm sẽ chốt sau (UI để sau).

42 chức năng, mỗi chức năng 1 file trong `use-cases/`. Ai làm chức năng nào xem [bản kế hoạch và phân công](https://github.com/teekawai/Event-Registration-and-Attendance-Management-System-Backend/blob/main/doc/plan.md). "Trạng thái": `Chưa làm` → `Đang làm` → `Xong` (xong = đạt Definition of Done trong CONTRIBUTING mục 11).

| Mã | Tên | File | Trạng thái |
|---|---|---|---|
| **Chung** | | | |
| FR-CM-01 | Đăng nhập | [FR-CM-01-dang-nhap.md](use-cases/FR-CM-01-dang-nhap.md) | Chưa làm |
| FR-CM-02 | Đăng xuất | [FR-CM-02-dang-xuat.md](use-cases/FR-CM-02-dang-xuat.md) | Chưa làm |
| FR-CM-05 | Giao diện theo role | [FR-CM-05-giao-dien-theo-role.md](use-cases/FR-CM-05-giao-dien-theo-role.md) | Chưa làm |
| **Admin** | | | |
| FR-AD-01 | Danh sách người dùng | [FR-AD-01-danh-sach-nguoi-dung.md](use-cases/FR-AD-01-danh-sach-nguoi-dung.md) | Chưa làm |
| FR-AD-02 | Tạo tài khoản Organiser | [FR-AD-02-tao-tai-khoan-organiser.md](use-cases/FR-AD-02-tao-tai-khoan-organiser.md) | Chưa làm |
| FR-AD-04 | Quản lý loại sự kiện | [FR-AD-04-quan-ly-loai-su-kien.md](use-cases/FR-AD-04-quan-ly-loai-su-kien.md) | Chưa làm |
| FR-AD-05 | Quản lý địa điểm | [FR-AD-05-quan-ly-dia-diem.md](use-cases/FR-AD-05-quan-ly-dia-diem.md) | Chưa làm |
| FR-AD-06 | Tạo sự kiện, gán Organiser | [FR-AD-06-tao-su-kien-gan-organiser.md](use-cases/FR-AD-06-tao-su-kien-gan-organiser.md) | Chưa làm |
| FR-AD-07 | Quản lý tất cả sự kiện | [FR-AD-07-quan-ly-tat-ca-su-kien.md](use-cases/FR-AD-07-quan-ly-tat-ca-su-kien.md) | Chưa làm |
| FR-AD-08 | Thống kê toàn hệ thống | [FR-AD-08-thong-ke-toan-he-thong.md](use-cases/FR-AD-08-thong-ke-toan-he-thong.md) | Chưa làm |
| FR-AD-09 | Xuất báo cáo | [FR-AD-09-xuat-bao-cao.md](use-cases/FR-AD-09-xuat-bao-cao.md) | Chưa làm |
| **Organiser** | | | |
| FR-OR-01 | Xem và sửa sự kiện | [FR-OR-01-xem-va-sua-su-kien.md](use-cases/FR-OR-01-xem-va-sua-su-kien.md) | Chưa làm |
| FR-OR-02 | Đổi trạng thái sự kiện | [FR-OR-02-doi-trang-thai-su-kien.md](use-cases/FR-OR-02-doi-trang-thai-su-kien.md) | Chưa làm |
| FR-OR-03 | Quản lý phiên | [FR-OR-03-quan-ly-phien.md](use-cases/FR-OR-03-quan-ly-phien.md) | Chưa làm |
| FR-OR-04 | Quản lý Staff | [FR-OR-04-quan-ly-staff.md](use-cases/FR-OR-04-quan-ly-staff.md) | Chưa làm |
| FR-OR-05 | Quản lý Speaker | [FR-OR-05-quan-ly-speaker.md](use-cases/FR-OR-05-quan-ly-speaker.md) | Chưa làm |
| FR-OR-06 | Danh sách đăng ký | [FR-OR-06-danh-sach-dang-ky.md](use-cases/FR-OR-06-danh-sach-dang-ky.md) | Chưa làm |
| FR-OR-07 | Chi tiết đăng ký | [FR-OR-07-chi-tiet-dang-ky.md](use-cases/FR-OR-07-chi-tiet-dang-ky.md) | Chưa làm |
| FR-OR-08 | Danh sách chờ | [FR-OR-08-danh-sach-cho.md](use-cases/FR-OR-08-danh-sach-cho.md) | Chưa làm |
| FR-OR-10 | Xét điều kiện chứng nhận | [FR-OR-10-xet-dieu-kien-chung-nhan.md](use-cases/FR-OR-10-xet-dieu-kien-chung-nhan.md) | Chưa làm |
| FR-OR-11 | Cấp chứng nhận | [FR-OR-11-cap-chung-nhan.md](use-cases/FR-OR-11-cap-chung-nhan.md) | Chưa làm |
| FR-OR-13 | Xuất XML | [FR-OR-13-xuat-xml.md](use-cases/FR-OR-13-xuat-xml.md) | Chưa làm |
| FR-OR-14 | Nhập XML | [FR-OR-14-nhap-xml.md](use-cases/FR-OR-14-nhap-xml.md) | Chưa làm |
| FR-OR-15 | Xem đánh giá | [FR-OR-15-xem-danh-gia.md](use-cases/FR-OR-15-xem-danh-gia.md) | Chưa làm |
| FR-OR-16 | Thống kê sự kiện | [FR-OR-16-thong-ke-su-kien.md](use-cases/FR-OR-16-thong-ke-su-kien.md) | Chưa làm |
| FR-OR-17 | Xuất báo cáo | [FR-OR-17-xuat-bao-cao.md](use-cases/FR-OR-17-xuat-bao-cao.md) | Chưa làm |
| **Staff** | | | |
| FR-ST-01 | Xem phiên | [FR-ST-01-xem-phien.md](use-cases/FR-ST-01-xem-phien.md) | Chưa làm |
| FR-ST-02 | Người đăng ký của phiên | [FR-ST-02-nguoi-dang-ky-cua-phien.md](use-cases/FR-ST-02-nguoi-dang-ky-cua-phien.md) | Chưa làm |
| FR-ST-03 | Check-in | [FR-ST-03-check-in.md](use-cases/FR-ST-03-check-in.md) | Chưa làm |
| FR-ST-04 | Đánh dấu vắng | [FR-ST-04-danh-dau-vang.md](use-cases/FR-ST-04-danh-dau-vang.md) | Chưa làm |
| FR-ST-05 | Kết quả điểm danh | [FR-ST-05-ket-qua-diem-danh.md](use-cases/FR-ST-05-ket-qua-diem-danh.md) | Chưa làm |
| **Speaker** | | | |
| FR-SP-01 | Phiên của tôi | [FR-SP-01-phien-cua-toi.md](use-cases/FR-SP-01-phien-cua-toi.md) | Chưa làm |
| FR-SP-02 | Người tham dự | [FR-SP-02-nguoi-tham-du.md](use-cases/FR-SP-02-nguoi-tham-du.md) | Chưa làm |
| FR-SP-03 | Xem đánh giá | [FR-SP-03-xem-danh-gia.md](use-cases/FR-SP-03-xem-danh-gia.md) | Chưa làm |
| **Participant / Khách** | | | |
| FR-PA-01 | Đăng ký tài khoản | [FR-PA-01-dang-ky-tai-khoan.md](use-cases/FR-PA-01-dang-ky-tai-khoan.md) | Chưa làm |
| FR-PA-02 | Danh sách sự kiện | [FR-PA-02-danh-sach-su-kien.md](use-cases/FR-PA-02-danh-sach-su-kien.md) | Chưa làm |
| FR-PA-03 | Chi tiết sự kiện | [FR-PA-03-chi-tiet-su-kien.md](use-cases/FR-PA-03-chi-tiet-su-kien.md) | Chưa làm |
| FR-PA-04 | Đăng ký phiên | [FR-PA-04-dang-ky-phien.md](use-cases/FR-PA-04-dang-ky-phien.md) | Chưa làm |
| FR-PA-05 | Hủy đăng ký | [FR-PA-05-huy-dang-ky.md](use-cases/FR-PA-05-huy-dang-ky.md) | Chưa làm |
| FR-PA-06 | Đăng ký của tôi | [FR-PA-06-dang-ky-cua-toi.md](use-cases/FR-PA-06-dang-ky-cua-toi.md) | Chưa làm |
| FR-PA-07 | Gửi đánh giá | [FR-PA-07-gui-danh-gia.md](use-cases/FR-PA-07-gui-danh-gia.md) | Chưa làm |
| FR-PA-08 | Chứng nhận của tôi | [FR-PA-08-chung-nhan-cua-toi.md](use-cases/FR-PA-08-chung-nhan-cua-toi.md) | Chưa làm |

## 10. Quyết định đã chốt

| Ngày | Quyết định | Lý do |
|---|---|---|
| 03/12 | Bỏ 7 FR (mục 2) | Giảm khối lượng, không ảnh hưởng yêu cầu bắt buộc của thầy |
| 05/12 | 1 Organiser nhiều sự kiện; 1 tài khoản / nhà tổ chức | Nhà tổ chức là đơn vị đứng tên sự kiện |
| 05/12 | 1 bảng `users`, không tách bảng theo role | Các role gần như cùng thuộc tính; đăng nhập/phân quyền đơn giản. Cột `role` đơn thay bằng bảng `user_roles` ngày 07/12 |
| 05/12 | Định danh bằng email | Ai cũng tham gia được, không phụ thuộc mã nội bộ của tổ chức nào |
| 05/12 | Bỏ `sessions.code`, giữ `registrations.code` | XML dùng id; mã đăng ký cần khó đoán để check-in |
| 05/12 | Tỷ lệ tham dự tính khi đọc, không lưu | Tránh dữ liệu lệch khi sửa điểm danh |
| 05/12 | Waitlist và điểm danh nằm trong `registrations` | 1 người / 1 phiên chỉ có 1 vòng đời; API vẫn có route riêng `/waitlist`, `/attendance` |
| 05/12 | Đánh dấu vắng bằng nút, không chạy job nền | Đơn giản, không cần hạ tầng chạy job nền |
| 06/12 | Tách `srs.md` thành `srs/` (overview, business rules, 1 file / use case) | Dễ đọc, dễ chia việc, Claude đọc đúng phần cần |
| 06/12 | ~~Mỗi email/tài khoản một role~~ (thay ngày 07/12) | |
| 06/12 | Xác thực: JWT stateless kèm refresh token (thống nhất với nhóm) | Không cần lưu phiên trên server. Hệ quả: refresh token không thu hồi trước khi hết hạn (BR-03) |
| 06/12 | Staff/Speaker là tài khoản dùng lại được, định danh bằng email; liên hệ đi qua Organiser | Một người làm nhiều sự kiện, không phải tạo lại tài khoản mỗi lần (BR-07) |
| 06/12 | ~~Tài khoản Staff/Speaker thuộc Organiser đã tạo~~ (thay ngày 07/12) | |
| 07/12 | Phạm vi là nền tảng quản lý sự kiện thông thường, không giới hạn trong một trường | Nhà tổ chức và người tham gia là bất kỳ ai |
| 07/12 | Một tài khoản nhiều role (`user_roles`); Admin/Organiser là tài khoản riêng; Staff/Speaker thêm vào tài khoản cá nhân khi được gán (A1) | Một người vừa tham dự vừa làm Staff/Speaker mà chỉ cần 1 email; vẫn đủ 5 role theo đề |
| 07/12 | Bỏ `users.managed_by_id`: Organiser nào cũng gán được Staff/Speaker theo email (BR-07) | Cùng một người làm cho nhiều nhà tổ chức là chuyện bình thường |
| 07/12 | Tài khoản chưa kích hoạt, kích hoạt bằng Đăng ký + mã kích hoạt (A4, BR-08) | Organiser không phải đặt/biết mật khẩu người khác; tài khoản tạo khi nhập XML dùng được; mã chặn việc người khác biết email chiếm tài khoản (review #122) |

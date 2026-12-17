# SEvent – API Contract

> Phiên bản 1.2, ngày 07/12/2026. Quy ước chung (mục 1) và danh sách endpoint (mục 2) mà FE và BE thống nhất. Base URL: `{API_URL}/api`, Swagger: `{API_URL}/swagger`.
> Thêm/bớt/đổi endpoint hoặc quy ước phải sửa file này **trong cùng PR** với code và báo cho bên FE. Sau M1 (09/12) chỉ được **thêm**, không đổi tên/bỏ trường hay mã lỗi.
> Cột `#` là số cố định, use case trong `srs/use-cases/` dùng số này để tham chiếu; không đánh lại số.

## 1. Quy ước chung

### 1.1 JSON và đặt tên
- Request và response là JSON UTF-8 (`Content-Type: application/json`), trừ file XML/CSV và XSD (#50–52, #56).
- Tên trường `camelCase` theo cột "Code" trong bảng thuật ngữ (`srs/00-overview.md` mục 4): `fullName`, `registrationDeadline`, `sessionId`.
- Id là số nguyên (`int`). Trường không có giá trị trả `null`, không bỏ trường.
- Thành công: `200 OK` (đọc, sửa, hành động), `201 Created` (tạo mới, kèm header `Location`), `204 No Content` (xóa, không có body).

### 1.2 Xác thực
- Gửi access token ở header `Authorization: Bearer <accessToken>`. Endpoint ghi "Public" không cần token.
- Access token là JWT chứa `sub` (user id), `email`, `name` và `role` (BR-03); tài khoản nhiều role có `role` là mảng (`srs/00-overview.md` A1). Refresh token chỉ dùng cho `POST /auth/refresh` (#3a); gửi refresh token ở header `Authorization` sẽ bị `401`.
- Thời hạn token và quy tắc refresh: theo **BR-03** (`srs/01-business-rules.md`). Cấu hình bằng `Jwt:AccessTokenMinutes`, `Jwt:RefreshTokenDays`.
- Response của đăng nhập/đăng ký:
  ```json
  {
    "accessToken": "eyJ...",
    "accessTokenExpiresAt": "2026-12-09T03:00:00+00:00",
    "refreshToken": "eyJ...",
    "refreshTokenExpiresAt": "2026-12-16T02:00:00+00:00",
    "user": { "id": 12, "email": "an.nguyen@example.com", "fullName": "Nguyễn Văn An", "roles": ["Participant", "Staff"] }
  }
  ```
- `POST /auth/refresh` (#3a), Public:
  - Request: `{ "refreshToken": "eyJ..." }`.
  - Response `200`: chỉ access token mới, refresh token giữ nguyên hạn cũ (BR-03):
    ```json
    { "accessToken": "eyJ...", "accessTokenExpiresAt": "2026-12-09T03:15:00+00:00" }
    ```
  - Lỗi: thiếu `refreshToken` → `400 VALIDATION_FAILED`; refresh token sai, hết hạn, là access token, hoặc tài khoản không còn → `401 UNAUTHORIZED`, FE xóa token và về `/login` (FR-CM-02).

### 1.3 Ngày giờ và enum
- Thời gian là chuỗi ISO 8601 **có offset**, BE luôn trả giờ UTC: `"2026-12-20T01:30:00+00:00"` (A5). FE gửi lên chuỗi có offset (`Z`, `+00:00` hoặc `+07:00` đều được), BE đổi về UTC. Chuỗi không có offset bị `400`.
- FE hiển thị và lọc theo ngày theo giờ Việt Nam (UTC+7). Tham số lọc theo ngày (`from`, `to`) là ngày `yyyy-MM-dd` theo giờ Việt Nam, bao gồm cả 2 đầu.
- Enum là chuỗi đúng tên trong code, phân biệt hoa thường: role, trả trong mảng `roles` (`Admin`, `Organiser`, `Staff`, `Speaker`, `Participant`), trạng thái sự kiện (`Draft`, `Published`, `RegistrationClosed`, `Completed`, `Cancelled`), trạng thái lượt đăng ký (`Confirmed`, `Waitlisted`, `Cancelled`, `Attended`, `Absent`), nguồn đăng ký (`Web`, `XmlImport`).

### 1.4 Lỗi (ProblemDetails)
Mọi lỗi trả `Content-Type: application/problem+json` theo [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457), thêm 3 trường `code`, `errors`, `traceId`:
```json
{
  "type": "https://tools.ietf.org/html/rfc9110#section-15.5.1",
  "title": "Dữ liệu không hợp lệ.",
  "status": 400,
  "detail": "Một hoặc nhiều trường không hợp lệ.",
  "instance": "/api/auth/register",
  "code": "VALIDATION_FAILED",
  "errors": { "password": ["Mật khẩu 8–64 ký tự, có ít nhất 1 chữ cái và 1 chữ số."] },
  "traceId": "00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01"
}
```
- `code`: mã lỗi ổn định, FE dựa vào đây để xử lý (không dựa vào `title`/`detail`).
- `title`, `detail`: tiếng Việt, hiển thị được cho người dùng; không chứa chi tiết kỹ thuật (NFR-05).
- `errors`: chỉ có khi lỗi gắn với trường (thường là `400 VALIDATION_FAILED`, có thể có ở `409`); key là tên trường `camelCase`, dòng XML dùng dạng `rows[3]`. Không có thì là `null`.
- Riêng `400 XML_INVALID` (#51, BR-52) có thêm 2 trường: `stage` (`Schema`: cú pháp/XSD/kích thước; `Business`: quy tắc nghiệp vụ BR-53…55) và `xmlErrors` (mảng `{ line, column, row, field, message }`: dòng/cột trong file, thứ tự `<registration>` bắt đầu từ 1 (`0` = cả file), tên phần tử). `errors` vẫn có, key dạng `rows[3].email` hoặc `file`. Ví dụ ở FR-OR-14.
- `traceId`: mã để tra log khi báo lỗi.

| HTTP | `code` | Khi nào |
|---|---|---|
| 400 | `VALIDATION_FAILED` | Sai định dạng/ràng buộc của dữ liệu gửi lên, tham số phân trang/sắp xếp sai |
| 400 | `XML_INVALID` | File XML sai XSD, quá kích thước hoặc có dòng lỗi (BR-50…56) |
| 401 | `UNAUTHORIZED` | Thiếu token, token sai hoặc hết hạn (kể cả refresh token ở #3a) |
| 401 | `INVALID_CREDENTIALS` | Sai email hoặc mật khẩu (BR-02) |
| 403 | `FORBIDDEN` | Sai role hoặc không có quyền sở hữu (BR-04) |
| 404 | `NOT_FOUND` | Tài nguyên không tồn tại, endpoint không tồn tại |
| 409 | `CONFLICT` | Trùng dữ liệu duy nhất (email, tên loại/địa điểm), đang được dùng nên không xóa được, gán trùng |
| 409 | `ALREADY_REGISTERED` | Đã có lượt đăng ký còn hiệu lực ở phiên (BR-22 mục 3) |
| 409 | `SCHEDULE_CONFLICT` | Trùng giờ: phiên cùng địa điểm (BR-19) hoặc lượt đăng ký phiên khác (BR-22 mục 4) |
| 422 | `INVALID_STATE` | Thao tác không hợp lệ với trạng thái hiện tại (chuyển trạng thái sai, sửa khi đã khóa…) |
| 422 | `REGISTRATION_CLOSED` | Sự kiện không mở đăng ký hoặc đã quá hạn (BR-22 mục 1–2) |
| 422 | `CHECKIN_NOT_ALLOWED` | Không check-in được lượt này (BR-28…30) |
| 500 | `INTERNAL_ERROR` | Lỗi không lường trước; không trả stack trace (NFR-05) |

Thêm mã mới: thêm dòng vào bảng này trong cùng PR với code, báo FE.

### 1.5 Phân trang, sắp xếp, tìm kiếm (NFR-07)
Áp dụng cho endpoint danh sách có ghi "phân trang" hoặc "tìm/lọc".

| Tham số | Mặc định | Ràng buộc |
|---|---|---|
| `page` | `1` | ≥ 1 |
| `pageSize` | `10` | 1–100; ngoài khoảng → `400 VALIDATION_FAILED` |
| `sort` | tùy endpoint | Tên trường `camelCase`, thêm `-` phía trước để giảm dần, nhiều trường cách nhau dấu phẩy: `sort=-startAt,name`. Mỗi endpoint ghi rõ các trường được sắp xếp; trường khác → `400` |
| `q` | — | Tìm gần đúng, không phân biệt hoa thường; endpoint ghi rõ tìm trên trường nào |

Bộ lọc riêng (ví dụ `role`, `status`, `from`, `to`) là tham số query cùng tên trường.

Response:
```json
{
  "items": [ { "id": 1, "name": "Workshop AI" } ],
  "page": 1,
  "pageSize": 10,
  "totalCount": 23,
  "totalPages": 3
}
```
`page` vượt quá `totalPages` trả `items: []`, không lỗi.

## 2. Danh sách endpoint

| # | Method | Endpoint | Mô tả |
|---|---|---|---|
| **Auth** ||||
| 1 | POST | `/auth/register` | Tự đăng ký tài khoản Participant, đăng nhập luôn sau khi đăng ký |
| 2 | POST | `/auth/login` | Đăng nhập bằng email + mật khẩu, trả access token và refresh token |
| 3 | GET | `/auth/me` | Thông tin và role của người đang đăng nhập |
| 3a | POST | `/auth/refresh` | Đổi refresh token lấy access token mới |
| **Users** ||||
| 4 | GET | `/users` | Danh sách người dùng (tìm, lọc role, phân trang) |
| 5 | POST | `/users/organisers` | Admin tạo tài khoản Organiser |
| 6 | GET | `/users/organisers/options` | Danh sách Organiser gọn cho dropdown |
| **Categories** ||||
| 7 | GET | `/categories` | Danh sách loại sự kiện chưa xóa |
| 8 | POST | `/categories` | Thêm loại sự kiện |
| 9 | PUT | `/categories/{id}` | Sửa loại sự kiện |
| 10 | DELETE | `/categories/{id}` | Xóa mềm loại sự kiện |
| **Venues** ||||
| 11 | GET | `/venues` | Danh sách địa điểm (tìm, lọc, phân trang) |
| 12 | GET | `/venues/{id}` | Chi tiết một địa điểm |
| 13 | POST | `/venues` | Thêm địa điểm |
| 14 | PUT | `/venues/{id}` | Sửa địa điểm |
| 15 | DELETE | `/venues/{id}` | Xóa mềm địa điểm |
| **Events** ||||
| 16 | GET | `/events` | Danh sách sự kiện, phạm vi theo role người gọi: Admin mọi sự kiện; Organiser sự kiện của mình (mọi trạng thái) và sự kiện công khai của người khác; còn lại chỉ sự kiện công khai (BR-15) |
| 17 | GET | `/events/{id}` | Chi tiết sự kiện kèm các phiên |
| 18 | POST | `/events` | Admin tạo sự kiện `Draft` và gán Organiser |
| 19 | PUT | `/events/{id}` | Sửa thông tin sự kiện |
| 20 | DELETE | `/events/{id}` | Xóa sự kiện `Draft` |
| 21 | POST | `/events/{id}/status` | Chuyển trạng thái sự kiện (sang `Completed` thì lượt `Confirmed` còn lại tự thành `Absent`) |
| 22 | GET | `/events/{id}/status-history` | Lịch sử đổi trạng thái sự kiện |
| **Sessions** ||||
| 23 | GET | `/events/{eventId}/sessions` | Danh sách phiên của sự kiện |
| 24 | POST | `/events/{eventId}/sessions` | Thêm phiên |
| 25 | PUT | `/sessions/{id}` | Sửa phiên |
| 26 | DELETE | `/sessions/{id}` | Xóa phiên chưa có lượt đăng ký |
| **Staff & Speaker** ||||
| 27 | GET | `/events/{eventId}/staff` | Danh sách Staff của sự kiện |
| 28 | POST | `/events/{eventId}/staff` | Gán Staff vào sự kiện (tài khoản dùng lại được, tạo mới nếu chưa có) |
| 29 | DELETE | `/events/{eventId}/staff/{userId}` | Gỡ Staff khỏi sự kiện |
| 30 | GET | `/sessions/{sessionId}/speakers` | Danh sách Speaker của phiên |
| 31 | POST | `/sessions/{sessionId}/speakers` | Gán Speaker vào phiên (tài khoản dùng lại được, tạo mới nếu chưa có) |
| 32 | DELETE | `/sessions/{sessionId}/speakers/{userId}` | Gỡ Speaker khỏi phiên |
| 33 | GET | `/me/staff-sessions` | Các phiên Staff đang đăng nhập được gán |
| 34 | GET | `/me/speaker-sessions` | Các phiên Speaker đang đăng nhập được gán |
| **Registrations** ||||
| 35 | POST | `/sessions/{sessionId}/registrations` | Đăng ký phiên, kết quả `Confirmed` hoặc `Waitlisted` |
| 36 | GET | `/me/registrations` | Các lượt đăng ký của Participant đang đăng nhập |
| 37 | POST | `/registrations/{id}/cancel` | Hủy lượt đăng ký, tự đẩy danh sách chờ |
| 38 | GET | `/sessions/{sessionId}/registrations` | Danh sách lượt đăng ký của phiên |
| 39 | GET | `/registrations/{id}` | Chi tiết lượt đăng ký kèm lịch sử trạng thái |
| 40 | GET | `/sessions/{sessionId}/waitlist` | Danh sách chờ của phiên theo thứ tự |
| **Attendance** ||||
| 41 | POST | `/sessions/{sessionId}/attendance/check-in` | Check-in bằng mã đăng ký hoặc email |
| 42 | POST | `/sessions/{sessionId}/attendance/finalize` | Chốt điểm danh, đánh dấu vắng các lượt còn `Confirmed` |
| 43 | GET | `/sessions/{sessionId}/attendance/summary` | Số liệu điểm danh của phiên |
| **Feedback** ||||
| 44 | POST | `/registrations/{id}/feedback` | Gửi đánh giá cho phiên đã có mặt |
| 45 | GET | `/sessions/{sessionId}/feedbacks` | Danh sách đánh giá và điểm trung bình của phiên |
| **Certificates** ||||
| 46 | GET | `/events/{eventId}/certificates/eligibility` | Danh sách xét điều kiện chứng nhận |
| 47 | POST | `/events/{eventId}/certificates/issue` | Cấp chứng nhận cho mọi người đủ điều kiện |
| 48 | GET | `/me/certificates` | Chứng nhận của Participant đang đăng nhập |
| 49 | GET | `/certificates/{id}` | Chi tiết một chứng nhận để in |
| **XML** ||||
| 50 | GET | `/events/{eventId}/registrations/export` | Xuất danh sách đăng ký ra file XML |
| 51 | POST | `/events/{eventId}/registrations/import` | Nhập danh sách đăng ký từ file XML |
| 52 | GET | `/xml/registrations.xsd` | Tải file XSD |
| **Reports** ||||
| 53 | GET | `/reports/summary` | KPI và bảng tổng hợp theo nhóm |
| 54 | GET | `/reports/trend` | Số lượt đăng ký mới theo ngày |
| 55 | GET | `/reports/details` | Drill-down: danh sách lượt tạo nên một con số |
| 56 | GET | `/reports/export` | Xuất bảng tổng hợp ra CSV hoặc XML |

Đăng xuất không có endpoint: FE xóa access token và refresh token (BR-03).

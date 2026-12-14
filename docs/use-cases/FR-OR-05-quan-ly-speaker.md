# FR-OR-05: Quản lý Speaker

- **Actor:** Organiser, Admin
- **Tiền điều kiện:** Sự kiện thuộc Organiser này.
- **Quy tắc liên quan:** [BR-05](../01-business-rules.md), [BR-06](../01-business-rules.md), [BR-07](../01-business-rules.md)
- **Quyền:** Organiser own (sự kiện có `organiser_id` = mình), Admin. Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền-đề-xuất).

## Luồng chính
1. Organiser mở 1 phiên trong tab Phiên, xem danh sách Speaker của phiên.
2. Thêm Speaker theo email, giống FR-OR-04 (tài khoản đã có thì gán + thêm role `Speaker`; chưa có thì tạo tài khoản chưa kích hoạt `Participant` + `Speaker`; tài khoản chưa kích hoạt thì response trả mã kích hoạt BR-08), gán vào **phiên**.
3. Gỡ Speaker khỏi phiên (không xóa tài khoản).

## Luồng thay thế / lỗi
- 2a. Email thuộc tài khoản `Admin`/`Organiser` → `409 CONFLICT`.
- 2b. Đã gán vào phiên này → `409 CONFLICT`.
- 2c. Email chưa có tài khoản mà thiếu họ tên → `400`.

## Dữ liệu
| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `email` | string | ✓ | Email hợp lệ, duy nhất toàn hệ thống (BR-01) |
| `fullName` | string | Khi email chưa có tài khoản | BR-06; bị bỏ qua nếu tài khoản đã có |
| `phone, organization` | string |  | Chỉ dùng khi tạo mới; `organization` hiện ở trang công khai (ví dụ "FPT Software") |

## Giao diện (web)
- Phần "Diễn giả" trong chi tiết phiên, tab "Phiên" của `/organiser/events/:id`.

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #30 `GET /sessions/{sessionId}/speakers`
- #31 `POST /sessions/{sessionId}/speakers`
- #32 `DELETE /sessions/{sessionId}/speakers/{userId}`

#30 `GET /sessions/12/speakers` (Organiser chủ sự kiện, Admin): mảng cùng dạng #27 (FR-OR-04), sắp theo `fullName`.

#31 `POST /sessions/12/speakers`: body và response giống #28 (FR-OR-04).
```json
{ "email": "minh.le@example.com", "fullName": "Lê Minh", "organization": "FPT Software" }
```
`201 Created`:
```json
{ "userId": 52, "email": "minh.le@example.com", "fullName": "Lê Minh", "phone": null, "organization": "FPT Software", "isActivated": false, "accountCreated": true, "activationCode": "R3HD8WNZ" }
```
Lỗi giống #28: thiếu họ tên `400` (2c); email Admin/Organiser hoặc đã gán vào phiên này `409` (2a, 2b); phiên của Organiser khác `403`; phiên không tồn tại `404`.

#32 `DELETE /sessions/12/speakers/52`: `204`. Không phải Speaker của phiên: `404`.

## Tiêu chí chấp nhận
- [ ] Given gán Speaker vào phiên, Then trang chi tiết sự kiện công khai hiện tên + đơn vị của Speaker ở phiên đó
- [ ] Given Speaker đã nói ở sự kiện của Organiser khác, When gán vào phiên của mình, Then được gán (BR-07)
- [ ] Given Speaker là tài khoản cá nhân, Then người đó vẫn đăng ký tham dự phiên khác được
- [ ] Given Speaker đã gán, When gán lại vào cùng phiên, Then `409`

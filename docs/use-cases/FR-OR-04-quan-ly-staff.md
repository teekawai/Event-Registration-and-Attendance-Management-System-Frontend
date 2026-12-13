# FR-OR-04: Quản lý Staff

- **Actor:** Organiser, Admin
- **Tiền điều kiện:** Sự kiện thuộc Organiser này.
- **Quy tắc liên quan:** [BR-06](../01-business-rules.md), [BR-07](../01-business-rules.md), [BR-08](../01-business-rules.md)
- **Quyền:** Organiser own (sự kiện có `organiser_id` = mình), Admin. Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền-đề-xuất).

## Luồng chính
1. Organiser mở tab Staff, thấy danh sách Staff đã gán.
2. Bấm "Thêm Staff", nhập email của Staff.
3. Nếu email đã là tài khoản cá nhân (của bất kỳ ai, do ai tạo) → gán luôn, thêm role `Staff` nếu chưa có, không sửa hồ sơ (BR-07).
4. Nếu chưa có → nhập thêm họ tên (bắt buộc), SĐT, đơn vị; BE tạo tài khoản cá nhân **chưa kích hoạt** (`Participant` + `Staff`) rồi gán. Organiser không đặt mật khẩu; response trả **mã kích hoạt** (chỉ một lần, BR-08), FE hiện mã kèm hướng dẫn "báo người này vào Đăng ký bằng đúng email và nhập mã" (A4).
   - Email là tài khoản cá nhân **chưa kích hoạt** → vẫn gán như bước 3, kèm mã kích hoạt mới thay mã cũ.
5. Gỡ: bấm "Gỡ" → chỉ xóa gán, không xóa tài khoản.

## Luồng thay thế / lỗi
- 3a. Email thuộc tài khoản `Admin`/`Organiser` → `409 CONFLICT`.
- 3b. Người này đã được gán vào sự kiện này → `409 CONFLICT`.
- 4a. Email chưa có tài khoản mà thiếu họ tên, hoặc sai BR-06 → `400`.

## Dữ liệu
| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `email` | string | ✓ | Email hợp lệ, duy nhất toàn hệ thống (BR-01) |
| `fullName` | string | Khi email chưa có tài khoản | BR-06; bị bỏ qua nếu tài khoản đã có |
| `phone, organization` | string |  | BR-06; chỉ dùng khi tạo mới |

Response có `activationCode` (string hoặc `null`): chỉ khác `null` khi tài khoản được gán chưa kích hoạt.

## Giao diện (web)
- Tab "Staff" trong `/organiser/events/:id`, modal thêm Staff.

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #27 `GET /events/{eventId}/staff`
- #28 `POST /events/{eventId}/staff`
- #29 `DELETE /events/{eventId}/staff/{userId}`

#27 `GET /events/5/staff` (Organiser chủ sự kiện, Admin): mảng, sắp theo `fullName`, không phân trang.
```json
[
  { "userId": 21, "email": "hung.tran@example.com", "fullName": "Trần Hùng", "phone": "0901234567", "organization": null, "isActivated": true },
  { "userId": 40, "email": "lan.pham@example.com", "fullName": "Phạm Lan", "phone": null, "organization": "CLB Tình nguyện", "isActivated": false }
]
```

#28 `POST /events/5/staff`, email đã là tài khoản cá nhân (bước 3; `fullName`, `phone`, `organization` bị bỏ qua):
```json
{ "email": "hung.tran@example.com" }
```
`201 Created`:
```json
{ "userId": 21, "email": "hung.tran@example.com", "fullName": "Trần Hùng", "phone": "0901234567", "organization": null, "isActivated": true, "accountCreated": false, "activationCode": null }
```
Email chưa có tài khoản (bước 4):
```json
{ "email": "lan.pham@example.com", "fullName": "Phạm Lan", "phone": null, "organization": "CLB Tình nguyện" }
```
`201 Created`, `activationCode` trả **một lần** (BR-08); `accountCreated = true`:
```json
{ "userId": 40, "email": "lan.pham@example.com", "fullName": "Phạm Lan", "phone": null, "organization": "CLB Tình nguyện", "isActivated": false, "accountCreated": true, "activationCode": "K7QM2XPA" }
```
Lỗi:
- Thiếu họ tên khi email chưa có tài khoản (4a): `400 VALIDATION_FAILED`, `errors.fullName`.
- Email của Admin/Organiser (3a) hoặc đã gán vào sự kiện này (3b): `409 CONFLICT`, `errors.email`.
- Sự kiện của Organiser khác: `403 FORBIDDEN`; sự kiện không tồn tại: `404 NOT_FOUND`.

Gán/gỡ được ở mọi trạng thái sự kiện (kể cả `Draft`, `Completed`, `Cancelled`); use case không giới hạn. Speaker (FR-OR-05) cũng vậy.

#29 `DELETE /events/5/staff/40`: `204`, không có body. Người này không phải Staff của sự kiện: `404 NOT_FOUND`.

## Tiêu chí chấp nhận
- [ ] Given email của một Participant đã kích hoạt, When thêm làm Staff, Then được gán, tài khoản có role `Participant` + `Staff`, vẫn đăng ký phiên được
- [ ] Given Staff đã được Organiser A gán, When Organiser B thêm cùng email vào sự kiện của B, Then được gán (BR-07)
- [ ] Given email của tài khoản Organiser, When thêm làm Staff, Then `409`
- [ ] Given email chưa có tài khoản, When thêm kèm họ tên, Then tạo tài khoản chưa kích hoạt và response có `activationCode`; đăng nhập bằng email đó bị `401` cho tới khi người đó Đăng ký kèm mã (FR-PA-01)
- [ ] Given tài khoản chưa kích hoạt, When gán lại (sự kiện khác), Then nhận mã mới, mã cũ hết dùng được
- [ ] Given gỡ Staff khỏi sự kiện, Then Staff vẫn đăng nhập được nhưng không còn thấy phiên của sự kiện đó
- [ ] Given email Staff đã có, kèm họ tên khác, When gán, Then tên tài khoản không đổi (BR-07)

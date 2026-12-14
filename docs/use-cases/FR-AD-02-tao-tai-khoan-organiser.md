# FR-AD-02: Tạo tài khoản Organiser

- **Actor:** Admin
- **Tiền điều kiện:** Đăng nhập Admin.
- **Quy tắc liên quan:** [BR-01](../01-business-rules.md), [BR-05](../01-business-rules.md), [BR-06](../01-business-rules.md)
- **Quyền:** Admin. Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền-đề-xuất).

## Luồng chính
1. Admin bấm "Tạo Organiser" trên trang Người dùng.
2. Admin nhập email, mật khẩu, họ tên người đại diện, SĐT, tên đơn vị.
3. FE validate, gọi API.
4. BE tạo tài khoản chỉ có role `Organiser` (A1), đã kích hoạt, trả `201`.
5. FE đóng form, làm mới danh sách, hiện toast thành công. Admin tự báo mật khẩu cho đơn vị (A4).

## Luồng thay thế / lỗi
- 3a. Sai ràng buộc (BR-05, BR-06) → `400`, lỗi gắn vào ô nhập.
- 4a. Email đã tồn tại (BR-01) → `409 CONFLICT`.

## Dữ liệu
| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `email` | string | ✓ | Email hợp lệ, duy nhất toàn hệ thống (BR-01) |
| `password` | string | ✓ | 8–64 ký tự, ≥ 1 chữ cái và ≥ 1 chữ số (BR-05) |
| `fullName` | string | ✓ | 2–100 ký tự (BR-06) |
| `phone` | string |  | 9–15 chữ số, cho phép `+` đầu |
| `organization` | string | ✓ | ≤ 200 ký tự |

## Giao diện (web)
- Modal "Tạo Organiser" trên `/admin/users`.

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #5 `POST /users/organisers`
- #6 `GET /users/organisers/options` (dùng ở FR-AD-06)

#5 `POST /users/organisers` (Admin):
```json
{ "email": "events@acme.vn", "password": "Acme2026x", "fullName": "Nguyễn Đại Diện", "phone": "+84901234567", "organization": "Công ty Acme" }
```
`201 Created`, `Location: /api/users` (contract không có endpoint xem 1 người dùng); body cùng dạng một dòng của #4 (FR-AD-01):
```json
{ "id": 35, "email": "events@acme.vn", "fullName": "Nguyễn Đại Diện", "roles": ["Organiser"], "phone": "+84901234567", "organization": "Công ty Acme", "isActivated": true, "createdAt": "2026-12-10T09:00:00Z" }
```
Sai ràng buộc (3a):
```json
{ "status": 400, "code": "VALIDATION_FAILED", "title": "Dữ liệu không hợp lệ.", "errors": { "password": ["Mật khẩu 8–64 ký tự, có ít nhất 1 chữ cái và 1 chữ số."] } }
```
Email đã có, so không phân biệt hoa thường (4a): `409 CONFLICT`, `errors.email` = `["Email đã được sử dụng."]`.

#6 `GET /users/organisers/options` (Admin): mảng mọi Organiser, sắp theo `fullName`, không phân trang.
```json
[
  { "id": 2, "fullName": "Nguyễn Đại Diện", "organization": "Công ty Acme" },
  { "id": 5, "fullName": "Trần Thu", "organization": "CLB Lập trình" }
]
```

## Tiêu chí chấp nhận
- [ ] Given email `Events@Acme.vn` đã có dạng `events@acme.vn`, When tạo, Then `409`
- [ ] Given mật khẩu `abcdefgh` (không có số), When tạo, Then `400` lỗi ở trường `password`
- [ ] Given tạo thành công, When Organiser đó đăng nhập, Then vào được `/organiser/events`
